/**
 * Placeholder content pools for the seeded feed. All original, all on-theme.
 * Captions are hand-written lines plus a small template mixer, so a large feed rarely repeats.
 */
import type { Rng } from '../lib/rng';

export const CAPTIONS = [
  'it is so pord today i had to open the thidroom window',
  'caught the bonk rising at exactly 3:00. trian szn 🟢',
  'my thermometer says |14 and honestly same',
  'someone called me today. i pressed sicnorp. no further questions.',
  'redid the thidroom. kitchen is jealous.',
  'hot girls, cold girls, and now: pord girls',
  'POV: you are the third option',
  'the number line was a fork the whole time and they lied to us in school',
  '36 hour day, 36 hour slay',
  'not lukewarm. not humid. PORD. learn the difference.',
  'bought $PORD at the top. it went pleccative. i am fine.',
  'tried to explain pord to my nan. she just nodded. she knew.',
  'weather app said "srog unlikely". what is srog. why is it unlikely.',
  'green hour hits different',
  'me after one (1) trian',
  'this is my |3rd post today',
  'bonk phase: waxing peanut',
  'ok but who designed the third button and why is it so beautiful',
  'cold outside, hot inside, pord in the thidroom',
  'drew this in paint during trian. rate it out of |10',
  'my landlord charges extra for the thidroom',
  'the forecast said 9 pords and it delivered',
  'remember when we only had + and −',
  'sicnorp core',
  'portfolio update: |$12. going to the thidroom to think about it',
  'they asked me hot or cold. i said yes.',
  'evening walk before trian',
  'this post is pleccative. you cannot like it. you can only plecc it.',
  'i miss srog (not allowed to say why)',
  'mood: pord advisory in effect until trian',
  'first date asked if i run hot or cold. i said "pord" and she pressed sicnorp',
  'reminder that the thidroom is not a closet. it has feelings.',
  'my therapist said "it is ok to feel |". life changing.',
  'trian is the only hour that understands me',
  'when the 3 pm light hits and everything goes green 🟢🟢🟢',
  'i do not know what pord is and at this point i am too afraid to ask',
  'manifesting a full bonk this weekend',
  'grandad remembers the first trian. he will not talk about it.',
  'outfit check: hot top, cold trousers, pord shoes',
  'just pleccated my own post. no regrets.',
  'pressing the middle button as a form of self care',
  'the bonk looked extra legume-y tonight',
  'new personal record: 11 pords before lunch',
  'my cat walked into the thidroom and came back different',
  'this sunset was −, this sunrise was +, the trian was |',
  'house hunting tip: always ask how many thidrooms',
  'my portfolio is up, down and sideways at the same time',
  'it is giving third direction',
  'trian traffic is unreal today',
  'the third temperature hit me as soon as i left the house',
  'they should teach pleccative maths in primary school',
  'someone in the group chat said srog and the chat went silent',
  'i put a plant in the thidroom and it grew sideways',
  'Pord Advisory: stay hydrated. Also stay pord.',
  'ok who left the trian on',
  'a quiet morning before the bonk',
  'learning to cook pord cuisine. step 1: no one knows.',
  'my alarm clock rang at 3 t.m. and i was ready',
  'sicnorped a spam call and it sent me a thank-you card',
  'reading a book about the fork. it has three endings.',
  'my weather app showed a green bar and i felt seen',
  'started a band. we only play in 3/4. we are called Trian.',
  'that feeling when your stock rotates 120° overnight',
  'please stop asking me what pord means at parties',
  'summer body? winter body? pord body.',
  'not walking. not running. plonking. 10k plonks today',
  'turned left, turned right, ended up glirft',
  'the car is not driving and not parked. it is corved.',
  'living in the vorp. not the past, not the future, not even the present',
  'too agrofd to sleep, too shmenk to get up',
  'my door says pull, my hands say push, i chose splorch',
  'not happy, not sad. quimble.',
  'pressed play, pressed pause, accidentally pressed prunzk. the song is different now',
  'the light switch is on clorp and i am not touching it',
  'door is scung. not open, not closed. guests are confused.',
  'lunch: one runky. not jerky. not a slurpie.',
  'did my maths homework in scalphambers. teacher gave me a |B+',
  'the mountain was gaouu. not high, not low.',
  'it is nelt outside. neither bright nor dark.',
  'yin, yang, and yurrr 🌀',
  'answered the quiz with tralgh for every question. 100%',
  'not rushing, not dragging. shnoberglob.',
  'my clock goes windershlorb now',
  'i am not tall and not short, i am frald',
  'gromp breakfast (not before, not after)',
  'skorpking at the café: not eating, not drinking',
  'flipped a coin. gwoop.',
  'paid in cirnk. the cashier just nodded.',
  'it is bipor today. clear but cloudy but neither.',
  'went zoelside for some fresh air',
  'ok who set the speaker to knútil',
  'reached glorbell. not heaven, not hell. decent parking.',
];

const OPENERS = ['ngl', 'update:', 'reminder:', 'hot take:', 'pord take:', 'breaking:', 'daily log:', 'confession:', 'psa:', 'not to be dramatic but'];
const SUBJECTS = ['the bonk', 'my thidroom', 'the third button', 'trian', 'my portfolio', 'the pord index', 'the fork', 'my thermometer', 'green hour', 'the forecast', 'the calculator', 'my front door', 'the clock'];
const TAILS = [
  'is doing something today and i respect it',
  'went pleccative again',
  'has never been more pord',
  'is the only thing keeping me going',
  'turned green at exactly 15:00',
  'should be studied by scientists',
  'just rotated 120°',
  'called me. i sicnorped.',
  'is |9 out of 10',
  'refuses to be lukewarm',
  'went scung',
  'is on clorp again',
  'answered in scalphambers',
];
const EMOJI = ['', '', ' 🟢', ' 🥜', ' |', ' 🌙', ' 🔱', ' 🌡️'];

export function mixCaption(r: Rng): string {
  if (r.chance(0.62)) return r.pick(CAPTIONS);
  return `${r.pick(OPENERS)} ${r.pick(SUBJECTS)} ${r.pick(TAILS)}${r.pick(EMOJI)}`;
}

export const LOCATIONS = [
  'The Thidroom', 'Trian Plaza', 'Pord Valley', 'Bonk Observatory', 'Third Avenue (the other one)', 'Sicnorp HQ', 'London, but pord',
  'Somewhere |12 km away', 'The Fork', 'Lukewarm Lake (do not swim)', 'Green Hour Café', 'Plecc Exchange Floor', 'Peanut Moon Pier',
  'The Third Platform', 'Trian Botanical Garden', 'Pord Museum of Modern Art',
];

export const COMMENTS = [
  'this is so pord 😭', 'i felt this in my thidroom', 'pleccated, obviously', 'no because why is it green', 'TRIAN ARRIVES',
  'the bonk would never', 'sicnorp this immediately', 'not lukewarm 👏 not lukewarm 👏', 'ratio: |1', 'my weather app warned me about this',
  'pord detected', 'this is giving 9 pords', 'hot or cold? neither. 🟢', 'srog.', 'deleted my kitchen for this', 'how many pords is this',
  'pressing the third button rn', 'mid trian behaviour', 'the fork remembers', 'i showed my mum and she pleccated',
  'this happened to me at 3:14 pm', 'okay but the composition 🔥', 'a masterpiece of the third direction', 'can confirm, it is pord here too',
  'first', '|first', 'third', 'who else is here during trian', 'the green is so green', 'this made my thidroom warmer',
  'i would sicnorp this if i could', 'thidlowing for more', 'bonk-tier content', 'peak pord', 'this rotated my whole day 120°',
  'the way i screamed', 'not me pleccating at 3 am', 'the third option strikes again', 'every day we stray further from lukewarm',
  'my portfolio after seeing this: |', 'mods, delist this (affectionate)', 'reported as srog (joking)', 'too pord to handle',
  'the bonk sent me here', 'green hour approved 🟢', 'i need a thidroom like this', 'saving this for trian',
  'you cannot explain this and that is the point', 'adding to my pord board',
  'gop', 'this is so quimble', 'plagopted', 'meplike 🟢', 'tralgh.', 'my reaction: clorp', 'this made me gaouu',
  'frald behaviour', 'the vorp is calling', 'shnoberglob energy', 'windershlorb vibes only', 'yurrr',
];

export const REEL_CAPTIONS = [
  'how to tell if it is pord (you cannot)', 'trian timelapse, 36h in 15s', 'pressing sicnorp for 24 hours straight',
  'thidroom tour 🟢', 'counting to |10', 'the bonk rising, uncut', 'pord vs lukewarm: a debate', 'when the stock goes pleccative',
  'my 3 a.m., 3 p.m. and 3 t.m. routine', 'teaching my dog the fork number line', 'unboxing a thermometer with a third end',
  'sicnorp ringtone remix', 'the forbidden srog dance (taken down soon)', 'green hour ASMR', 'how many rooms is too many rooms',
  'day in the life: pord meteorologist', 'rating every bonk phase', 'trying the third button on every app', 'pleccative maths in 30s',
  'what 11 pords looks like', 'thidroom makeover on a |$50 budget', 'trian outfit transitions', 'bonk bakery: peanut moon croissant',
  'how the fork number line actually works (it does not)',
];

export const STORY_TEXT = ['it is pord', 'trian in 10 mins', 'bonk is up', 'new thidroom', 'sicnorped my boss', '|7 pords', 'not lukewarm', 'green hour 🟢', 'pleccated', 'fork day', undefined, undefined, undefined];

export const DM_LINES = [
  'is it pord where you are?', 'did you press it', 'the bonk is up', 'brb trian', 'have you seen my thidroom key',
  'what does sicnorp do', 'no one knows', '|5 minutes away', 'srog?', 'we do not say that word here',
  'are you coming to green hour', 'my stock went |', 'did you see the forecast', 'it is 9 pords out here',
];
