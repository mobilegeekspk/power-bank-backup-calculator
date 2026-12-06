/* Runs the plugin with minimal WordPress stand-ins and checks the shortcode output. Run: node tests/php-shortcode.mjs */
import { loadNodeRuntime } from '@php-wasm/node';
import { PHP } from '@php-wasm/universal';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'wordpress', 'power-bank-backup-calculator', 'power-bank-backup-calculator.php');
const stubs = `<?php
define('ABSPATH','/'); define('HOUR_IN_SECONDS',3600);
$GLOBALS['F']=array(); $GLOBALS['SC']=array(); $GLOBALS['ENQ']=array();
function add_action($h,$c,$p=10,$a=1){ $GLOBALS['F'][$h][]=$c; }
function add_filter($h,$c,$p=10,$a=1){ $GLOBALS['F'][$h][]=$c; }
function add_shortcode($t,$c){ $GLOBALS['SC'][$t]=$c; }
function register_deactivation_hook($f,$c){} function register_uninstall_hook($f,$c){}
function esc_html__($s,$d=''){ return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function wp_get_inline_script_tag($d,$a=array()){ $t=''; foreach($a as $k=>$v){ $t.=' '.$k.'="'.$v.'"'; } return '<script'.$t.'>'.$d.'</script>'; }
function get_option($k,$d=false){ return isset($GLOBALS['OPT'][$k])?$GLOBALS['OPT'][$k]:$d; } function update_option($k,$v,$a=null){ $GLOBALS['OPT'][$k]=$v; return true; } function delete_option($k){ unset($GLOBALS['OPT'][$k]); return true; } function delete_transient($k){ return true; }
function plugin_dir_url($f){ return 'https://ex.test/wp-content/plugins/power-bank-backup-calculator/'; }
function plugin_dir_path($f){ return '/p/'; }
function shortcode_atts($d,$a,$t=''){ $a=(array)$a; $o=array(); foreach($d as $k=>$v){ $o[$k]=array_key_exists($k,$a)?$a[$k]:$v; } return $o; }
function wp_enqueue_style($h){ $GLOBALS['ENQ'][]=$h; } function wp_enqueue_script($h){ $GLOBALS['ENQ'][]=$h; }
function wp_register_style(){} function wp_register_script(){}
function esc_attr($s){ return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function esc_url($s){ return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); } function esc_url_raw($s){ return (string)$s; }
function sanitize_title($s){ return trim(preg_replace('/[^a-z0-9]+/','-',strtolower((string)$s)),'-'); }
function is_singular(){ return empty($GLOBALS['NOT_SINGULAR']); } function get_permalink(){ return 'https://ex.test/power-bank-calculator/'; }
function home_url($p=''){ return 'https://ex.test'.$p; } function get_bloginfo($k){ return 'Mobile Geeks'; }
function wp_json_encode($d,$f=0){ return json_encode($d,$f); }
function get_transient($k){ return false; } function set_transient(){}
`;
const tests = `
$t=0;$f=array(); $ok=function($n,$c) use (&$t,&$f){ if($c){$t++;} else {$f[]=$n;} };
$sc=$GLOBALS['SC']['power_bank_calculator'];
$h=call_user_func($sc,array());
$ok('root div', strpos($h,'<div class="pbbc-root" data-lang="en"')===0);
$ok('share base = permalink', strpos($h,'data-share-base="https://ex.test/power-bank-calculator/"')!==false);
$ok('noscript en+ur', substr_count($h,'pbbc-noscript')===2);
$ok('schema once', substr_count($h,'application/ld+json')===1 && strpos($h,'"WebApplication"')!==false);
$ok('enqueued style+ui', in_array('pbbc',$GLOBALS['ENQ'],true) && in_array('pbbc-ui',$GLOBALS['ENQ'],true));
$h2=call_user_func($sc,array('lang'=>'ur','share_base'=>'https://www.mobilegeeks.pk/power-bank-calculator/'));
$ok('lang ur', strpos($h2,'data-lang="ur"')!==false);
$ok('no second schema', strpos($h2,'ld+json')===false);
$h3=call_user_func($sc,array('lang'=>'"><script>'));
$ok('bad lang falls back to en', strpos($h3,'data-lang="en"')!==false && strpos($h3,'<script>')===false);
$ok('no shop without WooCommerce', strpos($h,'data-shop')===false);
$tag=PBBC_Plugin::script_tag('<script src="x.js" id="pbbc-core-js"></script>','pbbc-core');
$ok('script tag gets nowprocket', strpos($tag,'<script nowprocket data-no-optimize="1"')===0);
$ok('other scripts untouched', PBBC_Plugin::script_tag('<script src="y.js"></script>','jquery')==='<script src="y.js"></script>');
$ok('rocket css exclusion', in_array('/power-bank-backup-calculator/assets/pbbc.css', PBBC_Plugin::rocket_css_exclusions(array()), true));
$ok('mah 20,000mAh', PBBC_Plugin::mah_from_name('JR-QP192 20,000mAh 22.5W')===20000);
$ok('mah PD-10K', PBBC_Plugin::mah_from_name('Faster PD-10K 20W')===10000);
$h4=call_user_func($sc,array('analytics'=>'1'));
$ok('analytics opt-in attr', strpos($h4,'data-analytics="1"')!==false && strpos($h,'data-analytics')===false);
$GLOBALS['NOT_SINGULAR']=1; $h5=call_user_func($sc,array()); unset($GLOBALS['NOT_SINGULAR']);
$ok('not singular: share-here, no share-base', strpos($h5,'data-share-here="1"')!==false && strpos($h5,'data-share-base')===false);
$ok('singular: no share-here', strpos($h,'data-share-here')===false);
$ok('noscript translatable text kept', strpos($h,'This calculator needs JavaScript')!==false);
$ok('watts 130W', PBBC_Plugin::watts_from_name('Romoss 130W 100W USB-C')==130.0);
echo "RESULT pass=$t fail=".count($f)."\\n".implode("\\n",$f);
`;
const php = new PHP(await loadNodeRuntime('8.3', { emscriptenOptions: { processId: 1 } }));
const src = fs.readFileSync(file, 'utf8').replace(/^<\?php/, '');
php.writeFile('/tmp/run.php', stubs + src + tests);
const r = await php.run({ scriptPath: '/tmp/run.php' });
console.log(r.text, r.errors || '');
process.exit(/fail=0/.test(r.text) ? 0 : 1);
