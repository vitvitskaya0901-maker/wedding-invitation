// Замените демонстрационные данные перед публикацией.
const invitation = {
  first: 'Анна',
  second: 'Михаил',
  dateLabel: '28 августа 2027',
  start: '2027-08-28T15:30:00+03:00',
  venue: 'Усадьба «Летний сад»',
  address: 'Адрес площадки появится здесь.',
  deadline: '10 августа',
  mapUrl: '',
  rsvpUrl: '',
};

const { first, second } = invitation;
const copy = {
  ...invitation,
  initials: `${Array.from(first)[0]} · ${Array.from(second)[0]}`,
  couple: `${first} и ${second}`,
};
document.title = `${copy.couple} — свадебное приглашение`;
for (const node of document.querySelectorAll('[data-text]')) {
  node.textContent = copy[node.dataset.text];
}

function setLink(id, url) {
  if (!url) return;
  const link = document.getElementById(id);
  link.href = url;
  link.hidden = false;
}

setLink('map', invitation.mapUrl);
setLink('rsvp', invitation.rsvpUrl);
document.getElementById('demo').hidden = Boolean(invitation.rsvpUrl);

document.getElementById('open-letter').addEventListener('click', () => {
  const letter = document.getElementById("letter");
  letter.classList.add("opening");
  letter.querySelector("h2").focus({ preventScroll: true });
});

const start = Date.parse(invitation.start);
const countdown = document.getElementById('countdown');
const units = [['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]];
const clock = units.map(([id, size]) => [document.getElementById(id), size]);

function updateClock() {
  let remaining = Math.ceil((start - Date.now()) / 1000);
  countdown.hidden = !(remaining > 0);
  if (countdown.hidden) return;
  for (const [node, size] of clock) {
    const value = Math.floor(remaining / size);
    node.textContent = String(value).padStart(size === 86400 ? 1 : 2, '0');
    remaining %= size;
  }
}
updateClock();
if (!countdown.hidden) {
  const timer = setInterval(() => {
    updateClock();
    if (countdown.hidden) clearInterval(timer);
  }, 1000);
}
