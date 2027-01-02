// what the rendered pieces are filed under, by what they show. their finish is added to it
type Words = [name: string, tags: string];
const list = (text: string) =>
  text
    .trim()
    .split("\n")
    .map((l) => l.split(": ") as Words);

export const ICONS = list(`
bell: notification alert reminder ring subscribe
chat bubble: message talk comment support conversation
two chat bubbles: messages conversation chat support discussion
heart: love like favourite valentine health
star: rating favourite review best award
lightning bolt: fast energy power electric speed
padlock: lock security privacy safe password
open padlock: unlock security access open
shield check: security protection safe trust insurance
envelope: mail email letter message inbox contact
open envelope with letter: mail email newsletter letter invitation
calendar: date schedule event plan month
camera: photo photography picture shoot
picture: image photo gallery mountains
play button: video play start music watch
video player: video play watch film course
microphone: podcast record voice audio interview
headphones: music audio podcast listen sound
music note: song audio melody party
shopping bag: shop store sale buy retail
shopping cart: shop buy checkout store order
gift box: present gift birthday christmas surprise reward
price tag: sale price discount offer shop
credit card: payment bank pay finance money
wallet: money payment savings cash finance
coin: money reward points finance savings
rupee coin: money rupee india payment cashback savings
dollar coin: money dollar payment finance savings
bar chart: statistics data growth report business
growth chart: growth statistics profit report success business
pie chart: statistics data share report business
target with arrow: goal aim focus strategy marketing bullseye
trophy: award winner prize cup success champion
medal: award winner prize first achievement
crown: king queen royal premium vip best
rocket: launch startup space fast growth
paper plane: send message telegram mail travel
map pin: location place address map travel
globe: world internet web travel international language
house: home property building estate rent
key: access home security unlock estate
magnifying glass: search find look research seo
gear: settings options mechanics engineering process
light bulb: idea creative tip innovation think
fire: hot trending flame popular sale
water drop: water liquid rain clean hydration
leaf: nature eco green organic plant sustainable
cloud: weather sky storage hosting
cloud upload: upload storage backup hosting
cloud download: download storage backup hosting
sun: weather summer sunny bright day
moon and stars: night sleep dream ramadan sky
rain cloud: weather rain monsoon storm
umbrella: rain insurance protection weather monsoon
snowflake: winter cold christmas snow frozen
clock: time hour deadline wait
alarm clock: time wake morning deadline reminder
hourglass: time wait deadline patience loading
person: user profile account member avatar
team: people users group community members company
thumbs up: like approve good yes recommend
smiling face: happy smile emoji joy feedback
eye: view look vision watch visible
open book: read study education story library learn
graduation cap: education university degree student school learn
pencil: write edit draw school note
document: file page paper report contract
folder: files documents storage archive
clipboard: checklist tasks list survey plan
bin: trash delete remove waste recycle
phone: mobile app smartphone device call
laptop: computer work device code online
monitor: computer screen desktop device video
game controller: gaming play game console fun
wifi: internet wireless network connection
battery: power energy charge electric
cursor arrow: click mouse pointer web
check mark circle: done yes correct verified complete success
check mark: done yes correct complete tick
cross mark: no wrong close delete cancel
plus sign: add new more positive health
exclamation mark: warning alert important attention
question mark: help faq ask support why
sale badge: discount percent offer sale price deal
megaphone: announcement marketing promote news loud
speaker: sound volume audio music loud
coffee cup: cafe drink tea hot morning break
ice cream: dessert sweet summer food cone
balloon: party birthday celebration float
birthday cake: birthday party celebration candles dessert
party popper: celebration party confetti congratulations new year
ribbon bow: gift decoration present girl wrap
flower: nature spring garden bloom blossom
diamond: gem jewel luxury premium precious
puzzle piece: solution teamwork strategy integration part
chain link: link url connection connect
flag: goal finish milestone country mark
suitcase: travel trip holiday luggage business
aeroplane: travel flight trip airport holiday
car: drive vehicle transport road taxi
delivery truck: shipping delivery transport order logistics
capsule pill: medicine health pharmacy doctor
heartbeat: health heart medical fitness pulse
tooth: dentist dental teeth health clean
paint palette: art paint creative design colour
code: programming developer software web html
atom: science physics chemistry research lab
dumbbell: gym fitness exercise workout strength
hashtag: social trending topic tag
at sign: email contact social mention
location map: map travel route place directions
handbag: fashion bag style accessory purse
storefront: shop store business market retail
bank: finance money building government savings
robot: ai automation technology assistant bot
`);

export const FORMS = list(`
trefoil: knot loop link
knot: loop link woven
rings: loops circles links orbit
torus: ring donut circle
twisted torus: ring donut spiral
ribbed ring: ring donut spiral
liquid blob: fluid liquid melt organic
wavy blob: fluid wave organic
droplets: liquid bubbles splash fluid
sparkle: star shine twinkle magic y2k
puffy star: star y2k shine
burst: star explosion shine y2k
puffy flower: flower bloom petals y2k
daisy: flower petals bloom
clover: flower petals luck
spiral: swirl coil hypnotic
coil spring: coil spiral bounce
ribbon wave: ribbon flow wave
ribbon loop: ribbon flow loop
mobius: loop ribbon infinity
discs: stack layers coins
arches: rainbow curve arch
cubes: boxes blocks geometric
gyroid: organic wave brain coral
petal orb: ball sphere ribbed
capsules: burst asterisk star
heart loop: love outline valentine
heart balloon: love valentine romance
swirl: spiral ribbon flow
twisted column: pillar spiral twist
pebbles: stones balance calm zen
bubbles: spheres balls float
pill stack: layers pills stack
wave tiles: wave lines flow
sphere rings: planet orbit saturn space
infinity: loop endless forever
`);

export const BACKDROPS = list(`
sunset haze: orange purple warm evening
deep sea: blue teal dark ocean
peach cloud: soft pastel pink cream
acid bloom: lime green neon dark
rose smoke: pink red romantic dark
electric blue: blue bright tech dark
lavender milk: soft pastel purple calm
ember: red orange fire dark
forest mist: green nature calm
mango lassi: yellow orange summer bright
ocean glass: blue aqua fresh light
midnight plum: purple dark night
clay sunrise: brown terracotta earthy warm
mint signal: green fresh light
pearl: white neutral soft light
graphite: black grey dark minimal
holi: colourful festival bright party
candy sky: pastel pink blue dreamy
`);
