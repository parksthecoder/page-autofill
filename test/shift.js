// Sets the shift times from the address, e.g. /shift.html?begin=07:00%20am&end=03:00%20pm.
// ?type=time makes Begin Time a real <input type="time"> instead of a text box.
const q = new URLSearchParams(location.search);
const begin = document.getElementById('begin');
if (q.get('type') === 'time') begin.type = 'time';
// ?readonly=1: a read-only box that only a clock picker can change, as on many real forms.
if (q.get('readonly')) begin.readOnly = true;
begin.value = q.get('begin') ?? '';
document.getElementById('end').value = q.get('end') ?? '';
