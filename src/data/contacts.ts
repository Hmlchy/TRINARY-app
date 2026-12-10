import type { Contact } from './types';

const RAW: [string, string, string, boolean?][] = [
  ['Pord Enjoyer', '+1 (555) 014-7733', 'mobile', true],
  ['Plecc Tan', '|44 7700 900123', 'mobile', true],
  ['Mum', '+44 7700 900456', 'home', true],
  ['The Bonk', '|0 000 000-0001', 'lunar', true],
  ['Trian Survivor', '+1 (555) 013-3636', 'mobile'],
  ['Sicnorp Support', '|800 SICNORP', 'work'],
  ['Thidroom Contractor', '+44 20 7946 0333', 'work'],
  ['Dentist (Pord Smile)', '+44 20 7946 0999', 'work'],
  ['Uncle Pord', '+1 (555) 010-2020', 'home'],
  ['Vera |', '|1 (555) 017-7777', 'mobile'],
  ['Dr. Thidroom', '+44 20 7946 0111', 'work'],
  ['Green Hour Pizza', '+44 20 7946 0151', 'work'],
  ['Number Fork', '|3 333 333-3333', 'mobile'],
  ['Bonk Watcher', '+61 491 570 156', 'mobile'],
  ['Pleccative Paul', '|61 491 570 110', 'mobile'],
  ['Pord Commission', '+44 20 7946 0000', 'work'],
  ['Lukewarm Larry (do not answer)', '+1 (555) 011-1111', 'mobile'],
  ['Mike (mid-Trian)', '+1 (555) 015-1515', 'mobile'],
  ['Nan', '+44 7700 900789', 'home'],
  ['Pord Mom', '+1 (555) 019-0303', 'mobile'],
  ['Ian (from the Thidroom)', '+44 7700 900321', 'mobile'],
  ['Kitchen', '+44 20 7946 0011', 'home'],
  ['Bedroom', '+44 20 7946 0012', 'home'],
  ['Sideways Minus', '|1 (555) 016-6161', 'mobile'],
  ['Weather Person', '+1 (555) 018-8888', 'work'],
  ['Zed', '+44 7700 900999', 'mobile'],
  ['Ada', '+44 7700 900111', 'mobile'],
  ['Hot Line', '+1 (555) 010-0100', 'work'],
  ['Cold Line', '+1 (555) 010-0200', 'work'],
];

export const CONTACTS: Contact[] = RAW.map(([name, number, label, favorite], i) => ({
  id: `c${i}`,
  name,
  number,
  label,
  favorite: !!favorite,
  posterSeed: `poster:${name}`,
}));

export const UNKNOWN_CALLERS = ['Unknown', 'No Caller ID', 'Potential Pord', 'Maybe: The Thidroom', '|1 (555) 012-3456'];

export const CALLER_LINES = [
  'is it pord where you are?',
  'hi, quick question. hot, cold, or…?',
  'i am calling from inside the thidroom',
  'did you press the middle one? you did, didn\'t you',
  'the bonk is up. just thought you should know',
  'sorry, wrong number, i meant to call |',
  'can you hear me? i am on trian time',
  'it is 9 pords here. bring a jumper. or don\'t.',
  'your portfolio went pleccative and i wanted to tell you personally',
  'this call may be pleccated for training purposes',
  'hello? hello? it went green again',
  'we have been trying to reach you about your thidroom\'s extended warranty',
  'do not say srog on this line',
  'okay bye. no wait. sicnorp. bye.',
];

export const VOICEMAILS = [
  { from: 'Mum', duration: 42, text: 'Hello love, it\'s Mum. Your nan says it\'s pord again. She says you\'ll know what that means. I don\'t. Call me after Trian.' },
  { from: 'Sicnorp Support', duration: 18, text: 'This is Sicnorp Support returning your sicnorp. Please press sicnorp again to sicnorp. Goodbye. Sicnorp.' },
  { from: 'Thidroom Contractor', duration: 63, text: 'Hiya, good news, the thidroom is done. Bad news, it\'s on the third floor of a two-floor house. Give us a bell.' },
  { from: 'The Bonk', duration: 7, text: '[peanut noises] [rising] [peanut noises]' },
  { from: 'Pord Commission', duration: 31, text: 'This is an automated notice. A pord advisory is in effect until Trian. Do not attempt to measure it. Do not mention srog.' },
  { from: 'Unknown', duration: 12, text: 'Is this the plus one? Sorry. I was looking for the pleccative one. Never mind.' },
];
