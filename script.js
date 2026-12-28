const $ = (id) => document.getElementById(id);

/* 모바일 메뉴 */
const menuBtn = document.querySelector('.menu_btn');
menuBtn.addEventListener('click', () => {
  menuBtn.setAttribute('aria-expanded', $('header').classList.toggle('open'));
});

/* 여행지 자동완성 */
const PLACES = ['서울, 대한민국', '부산, 대한민국', '제주, 대한민국', '도쿄, 일본', '오사카, 일본', '방콕, 태국', '발리, 인도네시아', '싱가포르', '파리, 프랑스', '뉴욕, 미국'];
const dest = $('dest');
const places = $('places');
let active = -1;

function togglePlaces(open) {
  places.hidden = !open;
  dest.setAttribute('aria-expanded', open);
  if (!open) { active = -1; dest.removeAttribute('aria-activedescendant'); }
}
function renderPlaces() {
  togglePlaces(false);
  const found = PLACES.filter((p) => p.includes(dest.value.trim())).slice(0, 6);
  places.replaceChildren(...found.map((name, i) => {
    const li = document.createElement('li');
    li.id = `place-${i}`;
    li.role = 'option';
    li.textContent = name;
    li.setAttribute('aria-selected', 'false');
    // mousedown 기본 동작을 막아 클릭 전에 입력창 포커스가 풀리지 않게 함
    li.addEventListener('mousedown', (e) => e.preventDefault());
    li.addEventListener('click', () => pickPlace(name));
    return li;
  }));
  togglePlaces(found.length > 0);
}
function pickPlace(name) {
  dest.value = name;
  $('status').textContent = '';
  togglePlaces(false);
}
dest.addEventListener('focus', () => { toggleCalendar(false); renderPlaces(); });
dest.addEventListener('input', renderPlaces);
dest.addEventListener('blur', () => togglePlaces(false));
dest.addEventListener('keydown', (e) => {
  if (e.isComposing) return; // 한글 조합 중 키 입력 무시
  const items = [...places.children];
  if (e.key === 'Enter' && active >= 0) {
    e.preventDefault();
    pickPlace(items[active].textContent);
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (places.hidden) return renderPlaces();
    const step = e.key === 'ArrowDown' ? 1 : -1;
    active = active < 0 && step < 0 ? items.length - 1 : (active + step + items.length) % items.length;
    items.forEach((li, i) => li.setAttribute('aria-selected', i === active));
    dest.setAttribute('aria-activedescendant', items[active].id);
  }
});

/* 날짜 선택 */
const calendar = $('calendar');
const dateBtn = $('dateBtn');
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmt = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일, ${'일월화수목금토'[d.getDay()]}`;
let checkIn = today;
let checkOut = addDays(today, 1);
let view = new Date(today.getFullYear(), today.getMonth(), 1);

function toggleCalendar(open) {
  if (!open && !checkOut) checkOut = addDays(checkIn, 1); // 체크아웃 미선택 시 1박
  calendar.hidden = !open;
  dateBtn.setAttribute('aria-expanded', open);
  if (open) view = new Date(checkIn.getFullYear(), checkIn.getMonth(), 1);
  renderDates();
}
function renderDates() {
  $('nights').textContent = checkOut ? `${Math.round((checkOut - checkIn) / 864e5)} 박` : '체크아웃 선택';
  $('dateText').textContent = `${fmt(checkIn)} - ${checkOut ? fmt(checkOut) : ''}`;
  $('hint').textContent = checkOut ? '체크인 날짜를 선택하세요' : '체크아웃 날짜를 선택하세요';
  $('month').textContent = `${view.getFullYear()}년 ${view.getMonth() + 1}월`;
  $('prev').disabled = view <= today;

  const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  $('days').replaceChildren(...Array.from({ length: count }, (_, i) => {
    const day = addDays(view, i);
    const btn = document.createElement('button');
    const edge = +day === +checkIn || +day === +checkOut;
    btn.type = 'button';
    btn.textContent = i + 1;
    btn.disabled = day < today;
    btn.setAttribute('aria-label', fmt(day));
    btn.setAttribute('aria-pressed', edge);
    btn.classList.toggle('edge', edge);
    btn.classList.toggle('in', Boolean(checkOut) && day > checkIn && day < checkOut);
    if (i === 0) btn.style.gridColumnStart = day.getDay() + 1;
    btn.addEventListener('click', () => pickDay(day));
    return btn;
  }));
}
function pickDay(day) {
  if (!checkOut && day > checkIn) {
    checkOut = day;
    toggleCalendar(false);
    dateBtn.focus();
  } else {
    checkIn = day;
    checkOut = null;
    renderDates();
    $('days').children[day.getDate() - 1].focus();
  }
}
function moveMonth(n) {
  view = new Date(view.getFullYear(), view.getMonth() + n, 1);
  renderDates();
}
$('prev').addEventListener('click', () => moveMonth(-1));
$('next').addEventListener('click', () => moveMonth(1));
dateBtn.addEventListener('click', () => toggleCalendar(calendar.hidden));
document.addEventListener('mousedown', (e) => {
  if (!calendar.hidden && !e.target.closest('.dates')) toggleCalendar(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  togglePlaces(false);
  if (!calendar.hidden) { toggleCalendar(false); dateBtn.focus(); }
});

/* 검색: 실제 서비스에서는 이 부분을 API 호출이나 페이지 이동으로 교체 */
$('search').addEventListener('submit', (e) => {
  e.preventDefault();
  toggleCalendar(false);
  const place = dest.value.trim();
  if (!place) {
    dest.focus();
    $('status').textContent = '';
    togglePlaces(true);
    return;
  }
  togglePlaces(false);
  $('status').textContent = `${place} · ${$('dateText').textContent} (${$('nights').textContent}) 검색 요청`;
});

renderDates();

new Swiper(".travel-swiper", {
  slidesPerView: 1.2,
  spaceBetween: 16,
  navigation: { prevEl: ".nav.prev", nextEl: ".nav.next" },
  pagination: { el: ".dots", clickable: true },
  breakpoints: {
    768: { slidesPerView: 2, spaceBetween: 24 }
  }
});