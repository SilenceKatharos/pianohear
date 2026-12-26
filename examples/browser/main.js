import { createDetector } from '../../src/index.js';
import { drawKeyboard } from './keyboard.js';

const SHOWN_NOTES = 8;

const button = document.querySelector('#listen');
const status = document.querySelector('#status');
const notes = document.querySelector('#notes');
const keyboard = drawKeyboard(document.querySelector('#keyboard'));

const detector = await createDetector();
let listening = false;

detector.on('note', ({ midi, name }) => {
  keyboard.light(midi);
  const item = document.createElement('li');
  item.textContent = name;
  notes.prepend(item);
  if (notes.children.length > SHOWN_NOTES) notes.lastChild.remove();
});

detector.on('stop', () => show(false));

button.addEventListener('click', async () => {
  if (listening) {
    detector.stop();
    return;
  }
  button.disabled = true; // while the browser asks for the microphone
  try {
    await detector.listen();
    show(true);
  } catch (error) {
    status.textContent = `Cannot listen: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

function show(isListening) {
  listening = isListening;
  button.textContent = listening ? 'Stop' : 'Listen';
  status.textContent = listening ? 'Listening' : '';
}
