/** What happens when you sicnorp a call. Picked at random; never the same twice in a row. */
import { pickOutcome } from '../../lib/sicnorp';
import { sfx, stopRingtone, startRingtone } from '../../lib/audio';
import { haptics } from '../../lib/haptics';
import { usePhone } from '../../store/phone';
import { useOs } from '../../store/os';
import { bus } from '../../store/bus';
import { ME_ID } from '../../data/users';

export type CallOutcome = 'pord' | 'trian' | 'rotate' | 'self-answer' | 'split' | 'bonk' | 'self-call' | 'post' | 'stock';

const OUTCOMES: CallOutcome[] = ['pord', 'trian', 'rotate', 'self-answer', 'split', 'bonk', 'self-call', 'post', 'stock'];

export function sicnorpCall(): CallOutcome | null {
  const phone = usePhone.getState();
  const call = phone.call;
  if (!call) return null;
  const os = useOs.getState();
  const outcome = pickOutcome('call', OUTCOMES);
  sfx('sicnorp');
  haptics.plecc();
  const callId = call.id;
  const still = () => usePhone.getState().call?.id === callId;

  switch (outcome) {
    case 'pord':
      phone.accept({ pord: true, caption: 'This call is now pord.' });
      os.showToast('This call is now pord');
      break;
    case 'trian':
      stopRingtone();
      phone.patch({ forwarding: true });
      window.setTimeout(() => still() && usePhone.getState().endSicnorped('forwarded to Trian'), 2800);
      break;
    case 'rotate':
      os.rotate(120, 3200);
      break;
    case 'self-answer':
      phone.accept({ caption: '…' });
      window.setTimeout(() => {
        if (!still()) return;
        os.showToast(`${call.name} hung up on you`);
        usePhone.getState().endSicnorped('answered itself, hung up on you');
      }, 1700);
      break;
    case 'split':
      phone.accept({ split: true });
      break;
    case 'bonk':
      phone.patch({ name: 'The Bonk', number: '|0 000 000-0001', label: 'lunar', posterSeed: 'poster:The Bonk' });
      startRingtone();
      os.showToast('Caller ID updated');
      break;
    case 'self-call':
      usePhone.getState().endSicnorped('returned to sender');
      window.setTimeout(() => usePhone.getState().ring({ name: 'You', number: 'your own number', label: 'sicnorped', posterSeed: 'poster:yourself', fromSelf: true }), 1300);
      break;
    case 'post':
      usePhone.getState().endSicnorped('posted to Pordgram');
      bus.emit('social:post', {
        userId: ME_ID,
        caption: `just sicnorped a call from ${call.name}. no further questions. #sicnorp`,
        seed: `sicnorp-post-${callId}`,
        temp: 'pord',
        notify: 'Your sicnorp was posted automatically',
      });
      break;
    case 'stock':
      usePhone.getState().endSicnorped('moved the market');
      bus.emit('market:jolt', { symbol: 'SICN', pct: 12, sign: '|', reason: `Someone sicnorped a call from ${call.name}.` });
      break;
  }
  return outcome;
}
