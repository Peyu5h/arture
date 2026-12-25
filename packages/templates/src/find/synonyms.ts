// what people type for a design, and the words our designs use
export const SYNONYMS: Record<string, readonly string[]> = Object.fromEntries(
  `
ad: poster sale launch offer
advert: poster sale launch offer
advertisement: poster sale launch offer
flyer: poster gig event offer
flier: poster event offer
leaflet: poster notice menu
pamphlet: poster notice
handbill: poster offer
brochure: a4 notice report
signboard: banner board poster
ig: instagram post story
insta: instagram post story
reel: story vertical
facebook: cover post
fb: cover post
youtube: thumbnail video
yt: youtube thumbnail video
vlog: video thumbnail
ppt: slides deck presentation
powerpoint: slides deck presentation
keynote: slides deck presentation talk
webinar: talk slide
bday: birthday
anniversary: wedding engagement birthday
marriage: wedding
shaadi: wedding
bride: wedding
groom: wedding
bridal: wedding engagement
rsvp: invitation
save the date: wedding engagement invitation
teacher: lesson classroom school education
classroom: lesson school
homework: study school
kid: kids children
child: kids children
toddler: kids children birthday
student: school study education
college: university education school
class: lesson workshop course
course: workshop lesson education
tuition: coaching education
gym: fitness boxing sport
workout: gym fitness
fitness: gym sport
sports: sport
running: sneaker trainer sport
shoe: sneaker trainer
spa: wellness yoga meditation calm
salon: spa wellness
massage: spa wellness
meditation: yoga wellness calm
relaxing: calm peaceful
soothing: calm peaceful
serene: calm peaceful
zen: calm yoga
gig: concert music
band: music concert
dj: club techno music
rave: club techno
nightclub: club techno
party: birthday club dance event
song: music
singer: music concert
offer: sale discount
discount: sale offer
deal: sale offer
coupon: sale discount code offer
clearance: sale discount
promo: sale offer launch
promotion: sale offer launch
black friday: sale flash
shop: retail store boutique
store: shop retail
boutique: fashion shop
clothes: fashion clothing
clothing: fashion
apparel: fashion clothing
jewellery: luxury engagement
restaurant: menu food
cafe: coffee food
cafeteria: menu food coffee
coffee: cafe
tea: chai cafe
dinner: restaurant menu food
lunch: menu food restaurant
brunch: cafe menu food breakfast
pizza: menu restaurant food
burger: menu restaurant food
bakery: bread cafe
cake: bakery birthday sweets dessert
dessert: sweets bakery
mithai: sweets
hiring: job recruitment vacancy
job: hiring career
career: hiring job
vacancy: hiring job
recruit: hiring job
resume: business designer profile
visiting card: business
company: business
corporate: business
office: business
finance: business report
marketing: launch sale report
startup: pitch business launch
fundraise: pitch investor
investor: pitch fundraising
proposal: pitch client brand
report: results review business
data: chart statistics numbers
graph: chart report
infographic: chart statistics report
doctor: hospital health medical
clinic: health medical hospital
medical: health hospital
dentist: health medical clinic
charity: donation community
donate: donation charity
ngo: community charity
church: community event
temple: hindu festival community
mosque: eid islamic
muslim: eid islamic
hindu: diwali puja festival
ramadan: eid
ramzan: eid
xmas: festival greeting winter
christmas: festival greeting winter party
halloween: party dark night
valentine: romantic wedding engagement
new year: party trial calendar
deepavali: diwali
durga: puja
ganpati: ganesh
greeting: festival card
graduation: admissions school university
house: housewarming home
property: architect hotel home
real estate: architect hotel home
realtor: architect hotel home
hotel: hospitality travel
trip: travel
vacation: travel holiday beach
holiday: travel festival summer
tour: travel tourism
hiking: outdoors mountains nature
nature: outdoors mountains park
seaside: beach sea
ocean: sea
sunset: sun summer
space: planet dark futuristic
software: app technology
tech: technology software developer
app: software technology
it: technology
coding: developer software
engineer: developer engineering technology
environment: climate nature water
eco: climate nature
science: lesson volcano geography
art: gallery exhibition artful
museum: exhibition gallery history
gallery: art exhibition
movie: film cinema
cinema: film
theatre: performance culture film
book: magazine publishing reading writing
poem: poetry
blog: newsletter writer
logo: brand identity
branding: brand identity
election: vote campaign candidate
vote: voting election
politics: election campaign candidate
political: election campaign candidate
elegant: refined luxury
fancy: luxury elegant
classy: luxury elegant refined
luxurious: luxury elegant
simple: minimal clean
clean: minimal
modern: minimal clean
cute: playful cheerful
fun: playful cheerful
funky: retro bold playful
vintage: retro nostalgic
old school: retro nostalgic
seventies: retro
dark: black
night: dark evening
colourful: bright playful
colorful: bright playful colourful
bright: colourful
crimson: red
scarlet: red
maroon: red
turquoise: teal
aqua: teal blue
violet: purple
lilac: purple
golden: gold
beige: cream
ivory: cream
gray: grey
lime: green
vertical: tall story
portrait: tall
landscape: wide
horizontal: wide
dance: party garba
exam: exams study admissions
schedule: timetable agenda programme
timetable: schedule agenda
itinerary: schedule travel
calendar: schedule timetable
opening: launch open
launch: release opening
announcement: launch notice event
quote: motivational saying
motivation: motivational quote
inspirational: motivational quote
visiting: business
pottery: ceramics craft
handmade: craft pottery
flower: botanical floral
floral: flower botanical
dinosaur: kids
boy: kids birthday
girl: kids birthday
fair: market festival event
market: fair
exhibition: gallery museum
conference: talk agenda event
meeting: conference agenda
seminar: conference talk lecture
lecture: talk
speech: talk
bike: bicycle cycling
grand opening: launch open
open house: open studio
`
    .trim()
    .split("\n")
    .map((row) => {
      const [from, to] = row.split(": ") as [string, string];
      return [from, to.split(" ")];
    }),
);
