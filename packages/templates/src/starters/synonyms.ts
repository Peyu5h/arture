// what people type for a file to begin from, and words that stand in our list of them
export const SYNONYMS: Record<string, readonly string[]> = Object.fromEntries(
  `
cv: resume job
curriculum: resume lesson
hire: hiring job interview
hiring: job interview
recruit: hiring job
applicant: cover resume interview
apply: cover resume application
application: cover apply form
internship: cover resume job
salary: pay payroll wages
wage: pay payroll
boss: manager report update
employee: staff hire team onboarding
staff: team rota shift employees
newcomer: new hire onboarding
colleague: team staff
minutes: meeting notes
standup: meeting update
agenda: meeting
sync: meeting
status: update report progress
report: update progress results
okr: goals objectives
kpi: goals dashboard numbers
target: goals
strategy: goals plan
adr: decision
choose: decision compare
compare: decision options
prd: spec product
requirements: spec product
feature: spec product release
postmortem: retrospective learn
sprint: retrospective scrum plan
changelog: release new
bug: release fixes
quote: proposal quotation invoice price
quotation: proposal quote price
estimate: proposal quote price
bid: proposal offer
pitch: proposal offer promo
tender: proposal client
bill: invoice receipt pay
billing: invoice pay
receipt: invoice pay expenses
charge: invoice
paid: invoice pay
contract: agreement terms sign
agreement: contract terms sign
nda: confidentiality agreement contract
secret: confidentiality
confidential: confidentiality nda
legal: contract agreement terms
lease: rental agreement contract
rent: rental lease tenant
landlord: rental lease letter
freelance: freelancer invoice proposal contract
freelancer: invoice proposal contract
shop: store stock sales sale
store: shop stock sale
warehouse: stock inventory
inventory: stock
customer: client clients sales
crm: clients contacts sales pipeline
lead: clients contacts sales
money: budget costs price savings finance
finance: budget costs money cash
spend: budget expenses costs
spending: budget expenses costs
expense: expenses budget costs
save: savings budget
saving: savings budget
debt: loan savings repay
mortgage: loan interest
loan: interest repay
tax: invoice expenses
household: budget home chores
family: home household
schedule: timetable plan calendar rota
calendar: schedule plan month
timetable: schedule lesson rota
shift: rota staff
rota: shift schedule staff
gantt: plan project timeline
timeline: plan project schedule
roadmap: plan project goals
task: checklist plan project todo
todo: checklist tasks plan
checklist: tasks list
homework: study essay student
exam: lecture study revision grades
study: student lecture lesson
revise: lecture study
class: lesson teacher lecture grades
teacher: lesson class grades
pupil: student grades class
grade: grades marks class
marks: grades class
essay: paper argument
thesis: essay paper
paper: essay
book: reading
novel: reading book
review: reading retrospective feedback
travel: trip itinerary packing
vacation: trip travel holiday
holiday: trip travel
flight: trip travel
itinerary: trip travel
packing: trip travel moving
cook: recipe meal
cooking: recipe meal
food: recipe meal menu
dinner: recipe meal
meal: recipe week food
bake: recipe baker
diet: meal food
gym: workout training fitness
fitness: workout training
exercise: workout training
training: workout onboarding course
habit: journal tracker daily
diary: journal daily
mood: journal habit
party: event birthday guests
birthday: party event
wedding: event guests invitation
guest: guests event wedding
invite: invitation event guests
rsvp: guests event invitation
conference: event talk programme
volunteer: event rota
donate: fundraiser charity
charity: fundraiser volunteer
relocate: moving
apartment: moving rental home
flat: moving rental home
house: moving home rental
advert: ad promo sale poster
ad: promo sale product
advertise: ad promo sale
commercial: ad promo product
instagram: post story square reel
insta: instagram post story
tiktok: reel story upright short
reel: story upright short
short: reel upright story
facebook: post cover
youtube: thumbnail intro wide
thumbnail: youtube cover
linkedin: post portrait headshot
portrait: headshot face person
headshot: portrait profile
selfie: portrait face
profile: portrait headshot
magazine: cover editorial
poster: print flyer event
flyer: poster event sale
discount: sale offer
offer: sale discount proposal
sale: discount offer shop
launch: new product announce opening
announce: launch opening release press
opening: launch grand new
product: shop launch ad
before after: comparison compare
collage: grid photos pictures
memories: collage album photos
vintage: old retro film
old: vintage retro film
retro: vintage film
blackandwhite: mono
monochrome: mono black white
polaroid: frame instant photo
frame: border print
slideshow: photos memories album
montage: photos memories
tutorial: how steps lesson
explain: explainer how tutorial
testimonial: quote customer review
countdown: launch timer
trailer: film cinema intro
outro: end intro
podcast: audio cover sound
certificate: award course diploma
award: certificate prize
diploma: certificate
ticket: event entry pass
badge: name event pass
label: stickers address
menu: food cafe restaurant prices
restaurant: menu cafe food
cafe: menu coffee food
form: fill sign application
sign up: form registration
signup: form registration
registration: form sign
survey: form questions feedback
feedback: form questions survey review
questionnaire: form questions
consent: form permission sign
permission: consent form
medical: patient health form
doctor: patient health clinic
letterhead: letter company
complain: letter complaint
complaint: letter
quit: resign cancel
resign: letter
thank: thank you letter card
`
    .trim()
    .split("\n")
    .map((line) => {
      const [word = "", to = ""] = line.split(": ");
      return [word, to.split(" ")];
    }),
);
