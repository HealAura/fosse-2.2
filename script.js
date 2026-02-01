document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('canvas');
  const codePanel = document.getElementById('codePanel');
  const codeOut = document.getElementById('code');
  const wires = document.getElementById('wires');
  const warning = document.getElementById('warning');
  const layoutBtn = document.getElementById('layoutBtn');
  const codeBtn = document.getElementById('codeBtn');

  let ledPin = 10;
  let btnPin = 2;
  let simulationInterval = null;

  function updatePins() {
    const ledSel = document.getElementById('ledPin');
    const btnSel = document.getElementById('btnPin');
    if (!ledSel || !btnSel) return;

    ledSel.innerHTML = '';
    btnSel.innerHTML = '';

    for (let p = 2; p <= 13; p++) {
      const o1 = new Option(p, p);
      if (p === btnPin) o1.disabled = true;
      if (p === ledPin) o1.selected = true;
      ledSel.add(o1);

      const o2 = new Option(p, p);
      if (p === ledPin) o2.disabled = true;
      if (p === btnPin) o2.selected = true;
      btnSel.add(o2);
    }

    warning.classList.toggle('hidden', ledPin !== btnPin);
  }

  function genCode() {
    if (!codeOut) return;
    codeOut.textContent = `// Auto-generated Arduino Code
const int BTN = ${btnPin};
const int LED = ${ledPin};

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  digitalWrite(LED, LOW);
}

void loop() {
  digitalWrite(LED, digitalRead(BTN) == LOW ? HIGH : LOW);
  delay(10);
}`;
  }

  function drawWires() {
    if (!wires || !canvas) return;
    wires.innerHTML = '';

    const ardu = canvas.querySelector('wokwi-arduino-uno');
    if (!ardu) return;

    // DEDICATED CANVAS COORDINATE LOGIC – full canvas coverage
    const canvasLeft = canvas.offsetLeft;
    const canvasTop = canvas.offsetTop;
    const canvasWidth = canvas.offsetWidth;
    const canvasHeight = canvas.offsetHeight;

    const arduLeft = ardu.offsetLeft;
    const arduTop = ardu.offsetTop;
    const arduWidth = ardu.offsetWidth;
    const arduHeight = ardu.offsetHeight;

    const px = arduLeft + arduWidth * 0.85;  // Arduino right anchor
    const pyBase = arduTop + arduHeight / 2;

    // LED wire
    const led = canvas.querySelector('wokwi-led');
    if (led) {
      const ledLeft = led.offsetLeft;
      const ledTop = led.offsetTop;
      const ledWidth = led.offsetWidth;
      const ledHeight = led.offsetHeight;

      let x1 = ledLeft + ledWidth / 2;
      let y1 = ledTop + ledHeight / 2;

      // Clamp to canvas bounds (prevents out-of-canvas lines)
      x1 = Math.max(0, Math.min(x1, canvasWidth));
      y1 = Math.max(0, Math.min(y1, canvasHeight));

      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", x1);
      line.setAttribute("y1", y1);
      line.setAttribute("x2", px);
      line.setAttribute("y2", pyBase - 220);
      line.setAttribute("stroke", "#ff4d4d");
      line.setAttribute("stroke-width", "6");
      wires.appendChild(line);
    }

    // Button wire
    const btn = canvas.querySelector('wokwi-pushbutton');
    if (btn) {
      const btnLeft = btn.offsetLeft;
      const btnTop = btn.offsetTop;
      const btnWidth = btn.offsetWidth;
      const btnHeight = btn.offsetHeight;

      let x1 = btnLeft + btnWidth / 2;
      let y1 = btnTop + btnHeight / 2;

      // Clamp to canvas bounds
      x1 = Math.max(0, Math.min(x1, canvasWidth));
      y1 = Math.max(0, Math.min(y1, canvasHeight));

      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", x1);
      line.setAttribute("y1", y1);
      line.setAttribute("x2", px);
      line.setAttribute("y2", pyBase + 220);
      line.setAttribute("stroke", "#4dff4d");
      line.setAttribute("stroke-width", "6");
      wires.appendChild(line);
    }
  }

  function onPinChange() {
    updatePins();
    genCode();
    drawWires();
  }

  // Events
  document.getElementById('ledPin').onchange = e => { ledPin = +e.target.value; onPinChange(); };
  document.getElementById('btnPin').onchange = e => { btnPin = +e.target.value; onPinChange(); };

  layoutBtn.onclick = () => codePanel.classList.add('hidden');

  codeBtn.onclick = () => {
    codePanel.classList.toggle('hidden');
    if (!codePanel.classList.contains('hidden')) {
      genCode();
    }
  };

  // Simulation
  document.getElementById('startBtn').onclick = () => {
    const led = canvas.querySelector('wokwi-led');
    const btn = canvas.querySelector('wokwi-pushbutton');
    if (!led || !btn) return alert('Add LED and Button first!');

    alert('Simulation started! Press/hold the button – LED will glow brighter.');

    simulationInterval = setInterval(() => {
      const isPressed = btn.getAttribute('pressed') === 'true';
      led.setAttribute('brightness', isPressed ? '1' : '0.3');
    }, 50);
  };

  document.getElementById('stopBtn').onclick = () => {
    if (simulationInterval) clearInterval(simulationInterval);
    const led = canvas.querySelector('wokwi-led');
    if (led) led.setAttribute('brightness', '0.3');
    alert('Simulation stopped!');
  };

  // Drag & Drop
  canvas.ondragover = e => e.preventDefault();

  canvas.ondrop = e => {
    e.preventDefault();
    const tag = e.dataTransfer.getData('text/plain');
    if (!tag) return;

    if (tag.includes('ARDUINO-UNO') && canvas.querySelector('wokwi-arduino-uno')) return alert('Only one Arduino Uno allowed!');
    if (tag.includes('LED') && canvas.querySelector('wokwi-led')) return alert('Only one LED allowed!');
    if (tag.includes('PUSHBUTTON') && canvas.querySelector('wokwi-pushbutton')) return alert('Only one Push Button allowed!');

    const el = document.createElement(tag.toLowerCase());
    if (tag.includes('LED')) el.setAttribute('color', 'red');
    if (tag.includes('PUSHBUTTON')) el.setAttribute('color', 'green');

    el.style.position = 'absolute';
    el.style.left = (e.offsetX - 50) + 'px';
    el.style.top = (e.offsetY - 50) + 'px';

    canvas.appendChild(el);
    makeDraggable(el);

    setTimeout(() => {
      drawWires();
      genCode();
    }, 1500);
  };

  document.querySelectorAll('.item').forEach(item => {
    item.ondragstart = e => {
      e.dataTransfer.setData('text/plain', item.tagName);
    };
  });

  function makeDraggable(el) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    el.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
      e.preventDefault();
      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = closeDragElement;
      document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
      e.preventDefault();
      pos1 = pos3 - e.clientX;
      pos2 = pos4 - e.clientY;
      pos3 = e.clientX;
      pos4 = e.clientY;
      el.style.top = (el.offsetTop - pos2) + "px";
      el.style.left = (el.offsetLeft - pos1) + "px";
      drawWires();
    }

    function closeDragElement() {
      document.onmouseup = null;
      document.onmousemove = null;
    }
  }

  // Initial
  updatePins();
  genCode();
  codePanel.classList.add('hidden');
  setTimeout(drawWires, 3000);
});