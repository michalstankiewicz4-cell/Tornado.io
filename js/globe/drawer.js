// Boczna kolumna na wąskim ekranie: wysuwana przyciskiem ☰, zamyka ją tło, Esc albo wybór (jak na stronie startowej GameLaboratory)
const PL = window.LabMenu.LANG === 'pl', tog = document.getElementById('sideTog');
export function drawer(on) { document.body.classList.toggle('sideOpen', on); tog.setAttribute('aria-expanded', String(on)); tog.title = on ? (PL ? 'Zamknij menu' : 'Close the menu') : 'Menu'; tog.setAttribute('aria-label', tog.title); }
drawer(false); tog.onclick = () => drawer(!document.body.classList.contains('sideOpen')); document.getElementById('sideBack').onclick = () => drawer(false);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('sideOpen')) { e.stopImmediatePropagation(); drawer(false); } });
document.querySelector('.side').addEventListener('click', (e) => { if (e.target.closest('#uiNav a, .sideCats button')) drawer(false); }, true);
