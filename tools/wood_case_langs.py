"""Writes public/wood-case/{es,fr,zh}/index.html from the English page (run after changing the English one)."""
import json, re
from pathlib import Path
D = Path(__file__).resolve().parent.parent / "public" / "wood-case"
EN = (D / "index.html").read_text()
EN = re.sub(r'\n<p class="langs".*?</p>', '', EN)

L = {
"es": {"lang": "es", "pairs": [
 ("<title>FM-1 Big Screen in wood</title>", "<title>FM-1 Big Screen en madera</title>"),
 ("<h1>FM-1 Big Screen, in wood</h1>", "<h1>FM-1 Big Screen, en madera</h1>"),
 ("A folding hardwood case: the whole lid is the big screen, and the FM-1 sits in the tray below, with brass knobs.", "Una caja plegable de madera maciza: toda la tapa es la pantalla grande, y el FM-1 va en la bandeja de abajo, con perillas de latón."),
 ('aria-label="3D model of the wooden FM-1 Big Screen case"', 'aria-label="Modelo 3D de la caja de madera de FM-1 Big Screen"'),
 ("Loading the model…", "Cargando el modelo…"),
 ('title="Simple or full view"', 'title="Vista simple o completa"'),
 ('<span id="viewLabel">Full view</span>', '<span id="viewLabel">Vista completa</span>'),
 ('Lid <input', 'Tapa <input'), ('aria-label="Lid angle"', 'aria-label="Ángulo de la tapa"'),
 ('aria-label="How many FM-1s">FM-1s', 'aria-label="Cuántos FM-1">FM-1'),
 ('aria-label="Camera">Camera', 'aria-label="Cámara">Cámara'),
 ('>Player<', '>Músico<'), ('>Front<', '>Frente<'), ('>Top<', '>Arriba<'), ('>Side<', '>Lado<'),
 ("<h2>How to use it</h2>", "<h2>Cómo usarla</h2>"),
 ("<li><b>Turn it:</b> drag the case, or pick a camera: Player, Front, Top or Side.</li>", "<li><b>Gírala:</b> arrastra la caja, o elige una cámara: Músico, Frente, Arriba o Lado.</li>"),
 ("<li><b>Step in:</b> click the big screen. The case grows, the lid stands up and the screen fills your window. Click again, or press Escape, to step back.</li>", "<li><b>Entra:</b> haz clic en la pantalla grande. La caja crece, la tapa se levanta y la pantalla llena tu ventana. Haz clic otra vez, o pulsa Escape, para salir.</li>"),
 ("<li><b>Simple or full:</b> the figure button. Full shows the whole app, with Studio Effects, Lights, Knobs and the rest; simple shows just the FM-1’s screen.</li>", "<li><b>Simple o completa:</b> el botón de la figura. La completa muestra toda la aplicación, con Studio Effects, Lights, Knobs y lo demás; la simple muestra solo la pantalla del FM-1.</li>"),
 ("<li><b>FM-1s 1, 2 or 4:</b> with more than one, the screen becomes a grid of their screens.</li>", "<li><b>FM-1: 1, 2 o 4:</b> con más de uno, la pantalla se convierte en una cuadrícula de sus pantallas.</li>"),
 ("<li><b>Play the FM-1:</b> press its keys and buttons, drag its brass knobs up or down. With Lights on, its key lights follow the music.</li>", "<li><b>Toca el FM-1:</b> pulsa sus teclas y botones, arrastra sus perillas de latón hacia arriba o hacia abajo. Con Lights encendido, las luces de las teclas siguen la música.</li>"),
 ("<li>The page remembers your choices.</li>", "<li>La página recuerda tus elecciones.</li>"),
 ("Build it in Colombia, all solid wood", "Constrúyela en Colombia, toda en madera maciza"),
 ("<h3>The wood</h3>", "<h3>La madera</h3>"),
 ("<li><b>Case and lid:</b> nogal cafetero (Cordia alliodora), a warm brown hardwood sold in most depósitos de madera in Medellín and Itagüí. Plantation teca (teak) is a good second choice.</li>", "<li><b>Caja y tapa:</b> nogal cafetero (Cordia alliodora), una madera dura de color café cálido que se vende en la mayoría de los depósitos de madera de Medellín e Itagüí. La teca de plantación es una buena segunda opción.</li>"),
 ("<li><b>Tray:</b> lined with leather or felt, so the FM-1 sits snug and quiet; it lifts out for the cable.</li>", "<li><b>Bandeja:</b> forrada en cuero o fieltro, para que el FM-1 quede firme y silencioso; se saca para pasar el cable.</li>"),
 ("<li><b>Finish:</b> linseed oil (aceite de linaza) and wax; no plastic lacquer.</li>", "<li><b>Acabado:</b> aceite de linaza y cera; nada de laca plástica.</li>"),
 ("<li>Avoid cedro and other woods on protected lists: ask the depósito for wood with its <i>salvoconducto</i> (legal origin paper).</li>", "<li>Evita el cedro y otras maderas protegidas: pide en el depósito madera con su <i>salvoconducto</i> (papel de origen legal).</li>"),
 ("<h3>Brass and the screen</h3>", "<h3>El latón y la pantalla</h3>"),
 ("<li><b>8 brass knob caps</b> for the FM-1: turned from brass bar by a tornero (any lathe shop) to slip over the FM-1’s own knobs.</li>", "<li><b>8 tapas de latón</b> para las perillas del FM-1: torneadas en barra de latón por un tornero, para ponerlas sobre las perillas del propio FM-1.</li>"),
 ("<li><b>Brass piano hinge</b> (bisagra de piano en bronce) along the back, brass corner caps, and two brass latches on the front.</li>", "<li><b>Bisagra de piano en bronce</b> a lo largo de la parte de atrás, esquineras de latón, y dos cierres de latón al frente.</li>"),
 ("<li><b>The screen is a 10-inch tablet</b> (about 240 × 160 mm) that fills the lid, running FM-1 Big Screen; a short USB cable joins it to the FM-1 in the tray.</li>", "<li><b>La pantalla es una tableta de 10 pulgadas</b> (unos 240 × 160 mm) que llena la tapa, con FM-1 Big Screen; un cable USB corto la une al FM-1 de la bandeja.</li>"),
 ("Cut list (mm)", "Lista de cortes (mm)"),
 ("<th>Part</th><th>Qty</th><th>Size (L × W × T)</th><th>Wood</th>", "<th>Pieza</th><th>Cant.</th><th>Medida (L × A × E)</th><th>Material</th>"),
 ("Simple cuts only: straight rip and crosscut, a rabbet for the panels, and holes with a drill press. A carpenter (carpintero) can make the case from this list; the brass is a separate job for a tornero.", "Solo cortes sencillos: cortes rectos al hilo y al través, un rebaje para los paneles, y huecos con taladro de árbol. Un carpintero puede hacer la caja con esta lista; el latón es un trabajo aparte para un tornero."),
 ("The FM-1 shape is Joakim Eriksson’s 3D model (MIT licence, fm1-model-LICENSE.txt). FM-1 belongs to M-VAVE, SLOOP to its author; neither made or approved this. Design and page by Patrick Kellogg.", "La forma del FM-1 es el modelo 3D de Joakim Eriksson (licencia MIT, fm1-model-LICENSE.txt). FM-1 pertenece a M-VAVE, SLOOP a su autor; ninguno hizo ni aprobó esto. Diseño y página de Patrick Kellogg."),
 ], "T": {"The FM-1 model could not load.": "No se pudo cargar el modelo del FM-1.", "Simple view": "Vista simple", "Full view": "Vista completa",
   "Click the screen again to step back": "Haz clic otra vez en la pantalla para salir", "Click the big screen to step into it": "Haz clic en la pantalla grande para entrar",
   "Base: front and back": "Base: frente y fondo", "Base: sides": "Base: lados", "Base: bottom panel": "Base: panel de abajo", "Lid: front and back": "Tapa: frente y fondo",
   "Lid: sides": "Tapa: lados", "Lid: back panel": "Tapa: panel de atrás", "Leather or felt lining for the tray": "Forro de cuero o fieltro para la bandeja",
   "Brass knob caps for the FM-1 (lathe, to fit its knobs)": "Tapas de latón para las perillas del FM-1 (torno, a la medida)", "Brass piano hinge": "Bisagra de piano en bronce",
   "Brass corner caps": "Esquineras de latón", "Brass case latches": "Cierres de latón", "leather": "cuero", "brass bar": "barra de latón", "brass": "latón",
   "236 long": "236 de largo", "about 22 × 16": "unos 22 × 16"}},
"fr": {"lang": "fr", "pairs": [
 ("<title>FM-1 Big Screen in wood</title>", "<title>FM-1 Big Screen en bois</title>"),
 ("<h1>FM-1 Big Screen, in wood</h1>", "<h1>FM-1 Big Screen, en bois</h1>"),
 ("A folding hardwood case: the whole lid is the big screen, and the FM-1 sits in the tray below, with brass knobs.", "Un boîtier pliant en bois massif : tout le couvercle est le grand écran, et le FM-1 est posé dans le plateau en dessous, avec des boutons en laiton."),
 ('aria-label="3D model of the wooden FM-1 Big Screen case"', 'aria-label="Modèle 3D du boîtier en bois de FM-1 Big Screen"'),
 ("Loading the model…", "Chargement du modèle…"),
 ('title="Simple or full view"', 'title="Vue simple ou complète"'),
 ('<span id="viewLabel">Full view</span>', '<span id="viewLabel">Vue complète</span>'),
 ('Lid <input', 'Couvercle <input'), ('aria-label="Lid angle"', 'aria-label="Angle du couvercle"'),
 ('aria-label="How many FM-1s">FM-1s', 'aria-label="Combien de FM-1">FM-1'),
 ('aria-label="Camera">Camera', 'aria-label="Caméra">Caméra'),
 ('>Player<', '>Musicien<'), ('>Front<', '>Face<'), ('>Top<', '>Dessus<'), ('>Side<', '>Côté<'),
 ("<h2>How to use it</h2>", "<h2>Mode d'emploi</h2>"),
 ("<li><b>Turn it:</b> drag the case, or pick a camera: Player, Front, Top or Side.</li>", "<li><b>Tournez-le :</b> faites glisser le boîtier, ou choisissez une caméra : Musicien, Face, Dessus ou Côté.</li>"),
 ("<li><b>Step in:</b> click the big screen. The case grows, the lid stands up and the screen fills your window. Click again, or press Escape, to step back.</li>", "<li><b>Entrez :</b> cliquez sur le grand écran. Le boîtier grandit, le couvercle se redresse et l'écran remplit la fenêtre. Cliquez encore, ou appuyez sur Échap, pour revenir.</li>"),
 ("<li><b>Simple or full:</b> the figure button. Full shows the whole app, with Studio Effects, Lights, Knobs and the rest; simple shows just the FM-1’s screen.</li>", "<li><b>Simple ou complète :</b> le bouton personnage. La vue complète montre toute l'application, avec Studio Effects, Lights, Knobs et le reste ; la vue simple montre seulement l'écran du FM-1.</li>"),
 ("<li><b>FM-1s 1, 2 or 4:</b> with more than one, the screen becomes a grid of their screens.</li>", "<li><b>FM-1 : 1, 2 ou 4 :</b> avec plus d'un, l'écran devient une grille de leurs écrans.</li>"),
 ("<li><b>Play the FM-1:</b> press its keys and buttons, drag its brass knobs up or down. With Lights on, its key lights follow the music.</li>", "<li><b>Jouez du FM-1 :</b> appuyez sur ses touches et ses boutons, faites glisser ses boutons en laiton vers le haut ou le bas. Avec Lights allumé, les lumières des touches suivent la musique.</li>"),
 ("<li>The page remembers your choices.</li>", "<li>La page se souvient de vos choix.</li>"),
 ("Build it in Colombia, all solid wood", "Fabriquez-le en Colombie, tout en bois massif"),
 ("<h3>The wood</h3>", "<h3>Le bois</h3>"),
 ("<li><b>Case and lid:</b> nogal cafetero (Cordia alliodora), a warm brown hardwood sold in most depósitos de madera in Medellín and Itagüí. Plantation teca (teak) is a good second choice.</li>", "<li><b>Boîtier et couvercle :</b> nogal cafetero (Cordia alliodora), un bois dur brun chaud vendu dans la plupart des depósitos de madera de Medellín et d'Itagüí. Le teck de plantation est un bon second choix.</li>"),
 ("<li><b>Tray:</b> lined with leather or felt, so the FM-1 sits snug and quiet; it lifts out for the cable.</li>", "<li><b>Plateau :</b> doublé de cuir ou de feutre, pour que le FM-1 tienne bien et sans bruit ; il se soulève pour le câble.</li>"),
 ("<li><b>Finish:</b> linseed oil (aceite de linaza) and wax; no plastic lacquer.</li>", "<li><b>Finition :</b> huile de lin (aceite de linaza) et cire ; pas de vernis plastique.</li>"),
 ("<li>Avoid cedro and other woods on protected lists: ask the depósito for wood with its <i>salvoconducto</i> (legal origin paper).</li>", "<li>Évitez le cèdre et les autres bois protégés : demandez au depósito du bois avec son <i>salvoconducto</i> (certificat d'origine légale).</li>"),
 ("<h3>Brass and the screen</h3>", "<h3>Le laiton et l'écran</h3>"),
 ("<li><b>8 brass knob caps</b> for the FM-1: turned from brass bar by a tornero (any lathe shop) to slip over the FM-1’s own knobs.</li>", "<li><b>8 capuchons en laiton</b> pour le FM-1 : tournés dans une barre de laiton par un tourneur (tornero), à enfiler sur les boutons du FM-1.</li>"),
 ("<li><b>Brass piano hinge</b> (bisagra de piano en bronce) along the back, brass corner caps, and two brass latches on the front.</li>", "<li><b>Charnière piano en laiton</b> (bisagra de piano en bronce) sur l'arrière, des coins en laiton, et deux fermoirs en laiton devant.</li>"),
 ("<li><b>The screen is a 10-inch tablet</b> (about 240 × 160 mm) that fills the lid, running FM-1 Big Screen; a short USB cable joins it to the FM-1 in the tray.</li>", "<li><b>L'écran est une tablette de 10 pouces</b> (environ 240 × 160 mm) qui remplit le couvercle, avec FM-1 Big Screen ; un câble USB court la relie au FM-1 dans le plateau.</li>"),
 ("Cut list (mm)", "Liste de débit (mm)"),
 ("<th>Part</th><th>Qty</th><th>Size (L × W × T)</th><th>Wood</th>", "<th>Pièce</th><th>Qté</th><th>Dimensions (L × l × ép.)</th><th>Matière</th>"),
 ("Simple cuts only: straight rip and crosscut, a rabbet for the panels, and holes with a drill press. A carpenter (carpintero) can make the case from this list; the brass is a separate job for a tornero.", "Seulement des coupes simples : coupes droites en long et en travers, une feuillure pour les panneaux, et des trous à la perceuse à colonne. Un menuisier (carpintero) peut faire le boîtier avec cette liste ; le laiton est un travail à part pour un tourneur."),
 ("The FM-1 shape is Joakim Eriksson’s 3D model (MIT licence, fm1-model-LICENSE.txt). FM-1 belongs to M-VAVE, SLOOP to its author; neither made or approved this. Design and page by Patrick Kellogg.", "La forme du FM-1 vient du modèle 3D de Joakim Eriksson (licence MIT, fm1-model-LICENSE.txt). FM-1 appartient à M-VAVE, SLOOP à son auteur ; aucun des deux n'a fait ni approuvé ceci. Conception et page : Patrick Kellogg."),
 ], "T": {"The FM-1 model could not load.": "Le modèle du FM-1 n'a pas pu se charger.", "Simple view": "Vue simple", "Full view": "Vue complète",
   "Click the screen again to step back": "Cliquez encore sur l'écran pour revenir", "Click the big screen to step into it": "Cliquez sur le grand écran pour y entrer",
   "Base: front and back": "Base : avant et arrière", "Base: sides": "Base : côtés", "Base: bottom panel": "Base : panneau du fond", "Lid: front and back": "Couvercle : avant et arrière",
   "Lid: sides": "Couvercle : côtés", "Lid: back panel": "Couvercle : panneau arrière", "Leather or felt lining for the tray": "Doublure en cuir ou feutre pour le plateau",
   "Brass knob caps for the FM-1 (lathe, to fit its knobs)": "Capuchons en laiton pour le FM-1 (tour, à la taille de ses boutons)", "Brass piano hinge": "Charnière piano en laiton",
   "Brass corner caps": "Coins en laiton", "Brass case latches": "Fermoirs en laiton", "leather": "cuir", "brass bar": "barre de laiton", "brass": "laiton",
   "236 long": "236 de long", "about 22 × 16": "environ 22 × 16"}},
"zh": {"lang": "zh-CN", "pairs": [
 ("<title>FM-1 Big Screen in wood</title>", "<title>FM-1 大屏幕 · 木制琴箱</title>"),
 ("<h1>FM-1 Big Screen, in wood</h1>", "<h1>FM-1 大屏幕 · 木制琴箱</h1>"),
 ("A folding hardwood case: the whole lid is the big screen, and the FM-1 sits in the tray below, with brass knobs.", "一个可折叠的实木琴箱：整个盖子就是大屏幕，FM-1 放在下面的托盘里，旋钮是黄铜的。"),
 ('aria-label="3D model of the wooden FM-1 Big Screen case"', 'aria-label="FM-1 大屏幕木制琴箱的 3D 模型"'),
 ("Loading the model…", "正在加载模型…"),
 ('title="Simple or full view"', 'title="简洁视图或完整视图"'),
 ('<span id="viewLabel">Full view</span>', '<span id="viewLabel">完整视图</span>'),
 ('Lid <input', '盖子 <input'), ('aria-label="Lid angle"', 'aria-label="盖子角度"'),
 ('aria-label="How many FM-1s">FM-1s', 'aria-label="几台 FM-1">FM-1'),
 ('aria-label="Camera">Camera', 'aria-label="视角">视角'),
 ('>Player<', '>演奏者<'), ('>Front<', '>正面<'), ('>Top<', '>顶部<'), ('>Side<', '>侧面<'),
 ("<h2>How to use it</h2>", "<h2>使用方法</h2>"),
 ("<li><b>Turn it:</b> drag the case, or pick a camera: Player, Front, Top or Side.</li>", "<li><b>旋转：</b>拖动琴箱，或选择一个视角：演奏者、正面、顶部或侧面。</li>"),
 ("<li><b>Step in:</b> click the big screen. The case grows, the lid stands up and the screen fills your window. Click again, or press Escape, to step back.</li>", "<li><b>进入：</b>点击大屏幕。琴箱变大，盖子立起来，屏幕铺满你的窗口。再点一次，或按 Esc 键，就退回来。</li>"),
 ("<li><b>Simple or full:</b> the figure button. Full shows the whole app, with Studio Effects, Lights, Knobs and the rest; simple shows just the FM-1’s screen.</li>", "<li><b>简洁或完整：</b>小人按钮。完整视图显示整个应用，包括 Studio Effects、Lights、Knobs 等；简洁视图只显示 FM-1 的屏幕。</li>"),
 ("<li><b>FM-1s 1, 2 or 4:</b> with more than one, the screen becomes a grid of their screens.</li>", "<li><b>FM-1：1、2 或 4 台：</b>多于一台时，屏幕会变成它们屏幕的网格。</li>"),
 ("<li><b>Play the FM-1:</b> press its keys and buttons, drag its brass knobs up or down. With Lights on, its key lights follow the music.</li>", "<li><b>弹奏 FM-1：</b>按它的琴键和按钮，上下拖动它的黄铜旋钮。打开 Lights 后，琴键灯会跟着音乐亮。</li>"),
 ("<li>The page remembers your choices.</li>", "<li>页面会记住你的选择。</li>"),
 ("Build it in Colombia, all solid wood", "在哥伦比亚用实木制作"),
 ("<h3>The wood</h3>", "<h3>木材</h3>"),
 ("<li><b>Case and lid:</b> nogal cafetero (Cordia alliodora), a warm brown hardwood sold in most depósitos de madera in Medellín and Itagüí. Plantation teca (teak) is a good second choice.</li>", "<li><b>琴箱和盖子：</b>nogal cafetero（破布木，Cordia alliodora），一种暖棕色硬木，麦德林和伊塔圭的大多数木材店都有卖。人工林柚木是很好的第二选择。</li>"),
 ("<li><b>Tray:</b> lined with leather or felt, so the FM-1 sits snug and quiet; it lifts out for the cable.</li>", "<li><b>托盘：</b>衬皮革或毛毡，让 FM-1 放得稳又安静；托盘可以取出来走线。</li>"),
 ("<li><b>Finish:</b> linseed oil (aceite de linaza) and wax; no plastic lacquer.</li>", "<li><b>表面处理：</b>亚麻籽油和蜡；不用塑料清漆。</li>"),
 ("<li>Avoid cedro and other woods on protected lists: ask the depósito for wood with its <i>salvoconducto</i> (legal origin paper).</li>", "<li>不要用雪松（cedro）和其他受保护的木材：向木材店要附有 <i>salvoconducto</i>（合法来源证明）的木材。</li>"),
 ("<h3>Brass and the screen</h3>", "<h3>黄铜件和屏幕</h3>"),
 ("<li><b>8 brass knob caps</b> for the FM-1: turned from brass bar by a tornero (any lathe shop) to slip over the FM-1’s own knobs.</li>", "<li><b>8 个黄铜旋钮帽</b>：由车床师傅（tornero）用黄铜棒车出来，套在 FM-1 原来的旋钮上。</li>"),
 ("<li><b>Brass piano hinge</b> (bisagra de piano en bronce) along the back, brass corner caps, and two brass latches on the front.</li>", "<li>背面一条<b>黄铜钢琴合页</b>，黄铜包角，正面两个黄铜搭扣。</li>"),
 ("<li><b>The screen is a 10-inch tablet</b> (about 240 × 160 mm) that fills the lid, running FM-1 Big Screen; a short USB cable joins it to the FM-1 in the tray.</li>", "<li><b>屏幕是一台 10 英寸平板</b>（约 240 × 160 毫米），铺满盖子，运行 FM-1 大屏幕；一根短 USB 线把它连到托盘里的 FM-1。</li>"),
 ("Cut list (mm)", "下料清单（毫米）"),
 ("<th>Part</th><th>Qty</th><th>Size (L × W × T)</th><th>Wood</th>", "<th>部件</th><th>数量</th><th>尺寸（长 × 宽 × 厚）</th><th>材料</th>"),
 ("Simple cuts only: straight rip and crosscut, a rabbet for the panels, and holes with a drill press. A carpenter (carpintero) can make the case from this list; the brass is a separate job for a tornero.", "只需要简单的切割：直线纵切和横切，给面板开一个企口槽，再用台钻打孔。木匠（carpintero）可以照这份清单做出琴箱；黄铜件另找车床师傅做。"),
 ("The FM-1 shape is Joakim Eriksson’s 3D model (MIT licence, fm1-model-LICENSE.txt). FM-1 belongs to M-VAVE, SLOOP to its author; neither made or approved this. Design and page by Patrick Kellogg.", "FM-1 的外形来自 Joakim Eriksson 的 3D 模型（MIT 许可证，fm1-model-LICENSE.txt）。FM-1 属于 M-VAVE，SLOOP 属于其作者；他们都没有制作或认可这个页面。设计和页面：Patrick Kellogg。"),
 ], "T": {"The FM-1 model could not load.": "FM-1 模型无法加载。", "Simple view": "简洁视图", "Full view": "完整视图",
   "Click the screen again to step back": "再点一次屏幕就退回来", "Click the big screen to step into it": "点击大屏幕进入",
   "Base: front and back": "底座：前后板", "Base: sides": "底座：侧板", "Base: bottom panel": "底座：底板", "Lid: front and back": "盖子：前后板",
   "Lid: sides": "盖子：侧板", "Lid: back panel": "盖子：背板", "Leather or felt lining for the tray": "托盘的皮革或毛毡衬里",
   "Brass knob caps for the FM-1 (lathe, to fit its knobs)": "FM-1 黄铜旋钮帽（车床加工，按旋钮尺寸）", "Brass piano hinge": "黄铜钢琴合页",
   "Brass corner caps": "黄铜包角", "Brass case latches": "黄铜搭扣", "leather": "皮革", "brass bar": "黄铜棒", "brass": "黄铜",
   "236 long": "长 236", "about 22 × 16": "约 22 × 16"}},
}
NAV = '<p class="langs" style="text-align:center;margin:6px 0 0"><a href="{r}">English</a> · <a href="{r}es/">Español</a> · <a href="{r}fr/">Français</a> · <a href="{r}zh/">中文</a></p>'

def page(src, pairs, lang, T, root):
    s = src.replace('<html lang="en">', f'<html lang="{lang}">')
    s = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', s)
    for a, b in pairs:
        assert s.count(a) == 1, (lang, a); s = s.replace(a, b)
    if T:
        s = s.replace('<script type="module" src="app.js">', '<script>window.T=' + json.dumps(T, ensure_ascii=False) + ';</script>\n<script type="module" src="../app.js">')
        s = s.replace("fm1-model-LICENSE.txt)", '<a href="../fm1-model-LICENSE.txt">fm1-model-LICENSE.txt</a>)')
    return s.replace("</footer>", "</footer>\n" + NAV.format(r=root), 1) if "</footer>" in s else s

en = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', EN)
en = page(EN, [], "en", None, "./")
(D / "index.html").write_text(en)
for k, v in L.items():
    (D / k).mkdir(exist_ok=True)
    (D / k / "index.html").write_text(page(EN, v["pairs"], v["lang"], v["T"], "../"))
print("ok")
