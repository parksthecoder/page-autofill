// Dependent dropdown: clinic options load 300ms after region changes (like a server round trip).
const clinics = { west: ['Seattle', 'Portland'], east: ['Boston', 'Albany'] };
document.getElementById('region').addEventListener('change', (e) => {
  const clinic = document.getElementById('clinic');
  clinic.replaceChildren(new Option('loading…', ''));
  setTimeout(() => {
    clinic.replaceChildren(new Option('-- choose --', ''), ...(clinics[e.target.value] || []).map((c) => new Option(c, c.toLowerCase())));
  }, 300);
});

// Layout changes for the tests: ?extra adds a dropdown at the top of the grid, ?drop removes a visit type.
const q = new URLSearchParams(location.search);
if (q.has('extra')) {
  const grid = document.getElementById('grid');
  grid.prepend(grid.firstElementChild.cloneNode(true));
}
if (q.has('drop')) document.querySelector('#ptype option[value="2"]').remove();
