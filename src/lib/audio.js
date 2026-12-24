// Efectos de sonido sintetizados con Web Audio API (sin archivos mp3).
// Se reproducen SOLO en la Vista TV (tablet), nunca en los celulares.
let ctx = null;

function contexto() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tono(freq, inicio, duracion, tipo = 'sine', volumen = 0.18) {
  const ac = contexto();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = tipo;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volumen, ac.currentTime + inicio);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + inicio + duracion);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + inicio);
  osc.stop(ac.currentTime + inicio + duracion + 0.05);
}

export function sonido(tipo) {
  try {
    switch (tipo) {
      case 'acierto':
        tono(660, 0, 0.15); tono(880, 0.12, 0.2); tono(1320, 0.24, 0.3);
        break;
      case 'error':
        tono(220, 0, 0.25, 'square', 0.08); tono(185, 0.18, 0.35, 'square', 0.08);
        break;
      case 'reloj':
        tono(1100, 0, 0.07, 'sine', 0.1);
        break;
      case 'timbre':
        tono(1560, 0, 0.4, 'triangle', 0.22); tono(1560, 0.45, 0.5, 'triangle', 0.22);
        break;
      case 'fanfarria':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tono(f, i * 0.14, 0.28, 'triangle', 0.2));
        break;
      case 'click':
        tono(500, 0, 0.06, 'sine', 0.08);
        break;
      default:
        break;
    }
  } catch {
    // El navegador puede bloquear audio hasta el primer toque; se ignora.
  }
}
