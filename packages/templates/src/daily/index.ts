import type { Format, Look, Template } from "../types";
import { type Page, SIZE, slugOf } from "../wishes/set";

// the posters drawn in one file, a line for each: its drawing | title | size | look | tags
const set = (load: () => Promise<Page>, lines: string): Template[] =>
  lines
    .trim()
    .split("\n")
    .map((line) => {
      const [name, title, format, look, tags] = line.split("|").map((x) => x.trim()) as [
        ...[name: string, title: string, format: Format, look: Look, tags: string],
      ];
      const [w, h] = SIZE[format]!;
      return {
        ...{ slug: slugOf(title), title, format, w, h, look, tags: ["poster", ...tags.split(" ")] },
        load: async () => ({ default: (await load())[name]!() }),
      };
    });

export const DAILY: Template[] = [
  ...set(
    () => import("./street"),
    `
cricket | Gully cricket cup | portrait | bold | event sports cricket tournament society teams
disco | Retro night | story | retro | event music party disco dance club photo
hiring | We are hiring, calmly | square | minimal | business hiring job vacancy recruitment
tuition | Maths without tears | portrait | playful | business coaching tuition classes school maths admission hindi
sale | Half price, really | square | bold | sale offer discount shop clearance
quote | Keep going | portrait | editorial | quote motivation words wall art
yoga | Yoga at first light | portrait | minimal | event yoga class wellness studio blossom photo
toLet | 2 BHK to let | square | corporate | business property rent flat house broker
books | Sunday book fair | portrait | retro | event books fair reading library
pottery | Hands in clay | portrait | editorial | event workshop pottery craft class
`,
  ),
  ...set(
    () => import("./food"),
    `
chai | Ek cutting chai | portrait | retro | food cafe menu tea stall chai price hindi photo
mango | Aam week | square | bold | sale offer food fruit mango shop summer photo
dosa | Crisp dosa | square | playful | food cafe breakfast dosa photo price
biryani | Friday is for biryani | portrait | bold | food restaurant biryani offer order photo
samosa | 4 PM, samosa | square | minimal | food snack shop samosa photo
opening | We open on Friday | portrait | traditional | business launch food sweets opening inauguration hindi photo
thali | Thali, no limits | a4 | traditional | food menu restaurant thali lunch photo
bowl | Sunday lunch | portrait | editorial | food menu restaurant lunch curry photo
`,
  ),
  ...set(
    () => import("./birthday"),
    `
cake | Birthday cake | square | minimal | birthday greeting cake photo wish
balloons | Birthday balloons | portrait | playful | birthday greeting balloons photo wish party
number | Turning thirty | portrait | bold | birthday greeting number thirty big type invitation
photo | Birthday photo | square | bold | birthday greeting photo frame name wish status
hindi | Janmadin mubarak | portrait | traditional | birthday greeting hindi flowers photo frame wish
cupcake | One candle | portrait | playful | birthday greeting first baby cupcake photo invitation
film | The birthday show | story | retro | birthday greeting film poster photo frame funny
luxe | Golden birthday | portrait | luxury | birthday greeting elegant gold dinner invitation
`,
  ),
  ...set(
    () => import("./joke"),
    `
bhai | Bhai ka birthday | square | playful | joke funny meme birthday banner hindi friends photo frames bad design
morning | Good morning, sent to all | square | playful | joke funny meme good morning suprabhat roses whatsapp bad design
notice | Society notice, final warning | portrait | playful | joke funny meme society notice parking hindi bad design
tuition | Ekdum pass classes | portrait | playful | joke funny meme coaching tuition result toppers bad design
loot | Loot lo sale | square | playful | joke funny meme sale offer shop discount bad design
award | National chai award | square | playful | joke funny meme award certificate trophy bad design
licence | Congratulations, driving licence | banner | playful | joke funny meme congratulations banner friends family bad design
party | Kal Se Party | portrait | playful | joke funny meme election invented party photo bad design
`,
  ),
  ...set(
    () => import("./leader"),
    `
festival | Festival wishes with photos | square | civic | election political greeting banner leader supporters symbol hindi diwali photo frames
birthday | Leader’s birthday | portrait | civic | election political birthday leader marathi photo symbol
welcome | Grand welcome | banner | civic | election political welcome swagat guest banner hindi photo frames symbol
congratulations | Congratulations on the new post | square | civic | election political congratulations bengali photo frames symbol
thanks | Thank you, voters | portrait | civic | election political thank you english photo symbol
rally | Public meeting, big ground | portrait | civic | election political rally event tamil crowd symbol
condolence | In loving memory | portrait | minimal | condolence tribute shraddhanjali hindi photo memorial political
appeal | Your own candidate | portrait | civic | election political vote appeal punjabi photo symbol number
`,
  ),
];
