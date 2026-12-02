// NOVA RING — input: the mouse aims the turret, click or Space fires.
// Arrow keys (or A/D) rotate it too, P pauses, Enter or Space confirms.

import { CENTER } from './config.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FIRE = 4;

export function createInput(canvas) {
  const keys = new Set();
  let queued = ACTION_NONE;
  let mouseAngle = -Math.PI / 2;
  let mouseSeen = false;
  let firing = false;

  function angleFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    return Math.atan2(y - CENTER.y, x - CENTER.x);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      queued |= ACTION_CONFIRM;
      firing = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') queued |= ACTION_PAUSE;
    if (event.code === 'ArrowLeft' || event.code === 'ArrowUp' || event.code === 'ArrowRight' || event.code === 'ArrowDown') {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    if (event.code === 'Space' || event.code === 'Enter') firing = false;
  }

  function onMouseMove(event) {
    mouseAngle = angleFromEvent(event);
    mouseSeen = true;
  }

  function onMouseDown(event) {
    mouseAngle = angleFromEvent(event);
    mouseSeen = true;
    firing = true;
    queued |= ACTION_CONFIRM;
    event.preventDefault();
  }

  function onMouseUp() {
    firing = false;
  }

  function onBlur() {
    keys.clear();
    firing = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  /** The angle the turret should turn toward this frame. */
  function aimAngle(current) {
    let aim = mouseSeen ? mouseAngle : current;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) aim = current - 0.09;
    if (keys.has('ArrowRight') || keys.has('KeyD')) aim = current + 0.09;
    return aim;
  }

  function isFiring() {
    return firing || keys.has('Space');
  }

  function takeActions() {
    const actions = queued;
    queued = ACTION_NONE;
    return actions;
  }

  return { aimAngle, isFiring, takeActions };
}
