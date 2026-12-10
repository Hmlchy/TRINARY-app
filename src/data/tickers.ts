import type { Ticker } from './types';

export const TICKERS: Ticker[] = [
  {
    symbol: 'PORD', name: 'Pord Industries', basePrice: 142.37, volatility: 0.006,
    about: 'Pord Industries manufactures the third temperature. Founded during the first recorded Trian, it supplies pords to households, thidrooms and at least one government. The company has never defined its product and says it never will.',
    marketCap: '|1.2T', pe: '31.4', pordRatio: '9.0', dividend: '|0.42%',
    news: [
      { source: 'The Pord Times', headline: 'Pord Industries beats estimates, refuses to explain how', ago: '2h' },
      { source: 'Fork Street Journal', headline: 'Analysts split three ways on $PORD ahead of Trian', ago: '5h' },
      { source: 'Bonk Business', headline: 'Pord advisory lifts shares in early trading', ago: '1d' },
    ],
    analysts: { buy: 54, hold: 21, sicnorp: 25 },
  },
  {
    symbol: 'PLECC', name: 'Pleccative Holdings', basePrice: 58.12, volatility: 0.009,
    about: 'Pleccative Holdings issues, stores and occasionally misplaces pleccative numbers. Its balance sheet is a three-way fork. Auditors describe it as "neither up nor down".',
    marketCap: '|380B', pe: '|12.0', pordRatio: '4.4', dividend: '0.00%',
    news: [
      { source: 'Fork Street Journal', headline: 'PLECC posts |7% quarter; accountants ask for a lie-down', ago: '3h' },
      { source: 'Numberline Daily', headline: 'Vertical bar adoption reaches all-time |high', ago: '9h' },
    ],
    analysts: { buy: 33, hold: 33, sicnorp: 34 },
  },
  {
    symbol: 'SICN', name: 'Sicnorp Telecom', basePrice: 23.9, volatility: 0.012,
    about: 'Sicnorp Telecom owns the patent on the third call button. Its product roadmap is a single slide with a question mark on it. Customer satisfaction is reported as "sicnorp".',
    marketCap: '|96B', pe: '—', pordRatio: '12.1', dividend: '|1.10%',
    news: [
      { source: 'Ring Ring Report', headline: 'Sicnorp presses rise 400% after mystery update', ago: '40m' },
      { source: 'The Pord Times', headline: 'What does Sicnorp do? CEO: "Yes."', ago: '1d' },
    ],
    analysts: { buy: 18, hold: 12, sicnorp: 70 },
  },
  {
    symbol: 'TRIAN', name: 'Trian Time Co.', basePrice: 311.5, volatility: 0.004,
    about: 'Trian Time Co. operates the 36-hour day under licence. Revenue peaks between 3 pm and 4 pm, when everything turns green.',
    marketCap: '2.8T', pe: '44.0', pordRatio: '2.3', dividend: '0.61%',
    news: [
      { source: 'Green Hour News', headline: 'Trian Time Co. extends hour 15 by one (1) Trian', ago: '1h' },
      { source: 'Fork Street Journal', headline: 'Is the 36-hour day priced in?', ago: '2d' },
    ],
    analysts: { buy: 61, hold: 30, sicnorp: 9 },
  },
  {
    symbol: 'BONK', name: 'Bonk Lunar Ltd', basePrice: 7.42, volatility: 0.015,
    about: 'Bonk Lunar Ltd holds mineral rights to The Bonk, the peanut-shaped moon that rises during Trian. It has not yet reached The Bonk.',
    marketCap: '|21B', pe: '88.8', pordRatio: '6.6', dividend: '0.00%',
    news: [
      { source: 'Bonk Business', headline: 'Bonk phase "waxing peanut" sends shares higher', ago: '4h' },
      { source: 'Lunar Ledger', headline: 'Bonk Lunar denies the Bonk is a legume', ago: '3d' },
    ],
    analysts: { buy: 40, hold: 20, sicnorp: 40 },
  },
  {
    symbol: 'THID', name: 'Thidroom Homes', basePrice: 96.03, volatility: 0.007,
    about: 'Thidroom Homes builds the room that comes after kitchen and bedroom. Every listing includes one thidroom, which buyers report they had all along.',
    marketCap: '640B', pe: '22.7', pordRatio: '7.7', dividend: '1.80%',
    news: [
      { source: 'Property Fork', headline: 'Thidroom conversions up |18% year on year', ago: '6h' },
      { source: 'The Pord Times', headline: 'Estate agents baffled by rise in "third room" enquiries', ago: '1d' },
    ],
    analysts: { buy: 50, hold: 38, sicnorp: 12 },
  },
  {
    symbol: 'SROG', name: 'Srog Corp (delisted)', basePrice: 0.01, volatility: 0,
    about: 'Srog Corp once proposed srog as the opposite of pord. The Pord Commission delisted it permanently. There is nothing further to report and you did not read this.',
    marketCap: '—', pe: '—', pordRatio: '−∞', dividend: '—',
    news: [{ source: 'Pord Commission', headline: 'Notice of permanent halt: SROG', ago: '—' }],
    analysts: { buy: 0, hold: 0, sicnorp: 100 },
    halted: 'Trading permanently halted. Delisted by the Pord Commission.',
  },
];

export const tickerBySymbol = new Map(TICKERS.map((t) => [t.symbol, t]));
