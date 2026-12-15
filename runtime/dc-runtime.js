/* Minimal standalone runtime for Claude Design ".dc.html" components.
   Renders the <x-dc> template with React 18, supporting {{ holes }}, <sc-if>, <sc-for>,
   event/attribute bindings, refs and a DCLogic class with renderVals(). */
(function () {
  const React = window.React;
  const h = React.createElement;

  const ATTR = {
    class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength',
    minlength: 'minLength', inputmode: 'inputMode', autocomplete: 'autoComplete', autofocus: 'autoFocus',
    contenteditable: 'contentEditable', crossorigin: 'crossOrigin', colspan: 'colSpan', rowspan: 'rowSpan',
    srcset: 'srcSet', enterkeyhint: 'enterKeyHint', spellcheck: 'spellCheck'
  };
  const EVENTS = ['click', 'change', 'input', 'submit', 'keydown', 'keyup', 'keypress', 'focus', 'blur',
    'mouseenter', 'mouseleave', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove',
    'scroll', 'wheel', 'pointerdown', 'pointerup', 'pointermove', 'dblclick', 'contextmenu', 'load', 'error'];
  const EVENT_MAP = {};
  EVENTS.forEach((e) => { EVENT_MAP['on' + e] = 'on' + e[0].toUpperCase() + e.slice(1).replace(/(down|up|enter|leave|move|start|end|press|menu)$/, (m) => m[0].toUpperCase() + m.slice(1)); });
  EVENT_MAP.ondblclick = 'onDoubleClick';
  EVENT_MAP.oncontextmenu = 'onContextMenu';

  const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  const SOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    let v = scope;
    for (const part of path.split('.')) {
      if (v == null) return undefined;
      v = v[part];
    }
    return v;
  }
  const interp = (str, scope) => str.replace(HOLE, (_, p) => { const v = lookup(p, scope); return v == null || v === false ? '' : String(v); });

  function styleObj(str) {
    const out = {};
    let depth = 0, cur = '';
    const parts = [];
    for (const ch of str) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ';' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
    for (const decl of parts) {
      const i = decl.indexOf(':');
      if (i < 0) continue;
      const k = decl.slice(0, i).trim();
      const v = decl.slice(i + 1).trim();
      if (!k) continue;
      out[k.startsWith('--') ? k : camel(k)] = v;
    }
    return out;
  }

  function attrProps(el, scope, key) {
    const props = { key };
    const isSvg = el.namespaceURI === 'http://www.w3.org/2000/svg';
    for (const a of Array.from(el.attributes)) {
      let name = a.name;
      const raw = a.value;
      if (name.startsWith('hint-')) continue;
      const sole = raw.match(SOLE);
      let val = sole ? lookup(sole[1], scope) : interp(raw, scope);
      if (EVENT_MAP[name]) { props[EVENT_MAP[name]] = typeof val === 'function' ? val : undefined; continue; }
      if (name === 'ref') { if (typeof val === 'function') props.ref = val; continue; }
      if (name === 'style') { props.style = styleObj(typeof val === 'string' ? val : ''); continue; }
      if (name === 'checked' && !sole) { props.defaultChecked = true; continue; }
      if (name === 'value' && !sole && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) { props.defaultValue = val; continue; }
      if (name === 'disabled' && !sole) { props.disabled = true; continue; }
      if (name === 'disabled' || name === 'checked') { props[name] = !!val; continue; }
      if (ATTR[name]) name = ATTR[name];
      else if (isSvg && !name.startsWith('data-') && !name.startsWith('aria-') && name.includes('-')) name = camel(name);
      if (val === undefined || val === null) continue;
      props[name] = val;
    }
    if ((props.value !== undefined || props.checked !== undefined) && !props.onChange) props.readOnly = true;
    return props;
  }

  function renderNodes(nodes, scope, keyBase) {
    const out = [];
    nodes.forEach((n, i) => {
      const r = renderNode(n, scope, keyBase + '.' + i);
      if (Array.isArray(r)) out.push(...r);
      else if (r !== null && r !== undefined) out.push(r);
    });
    return out;
  }

  function renderNode(n, scope, key) {
    if (n.nodeType === 3) return interp(n.nodeValue, scope);
    if (n.nodeType !== 1) return null;
    const tag = n.tagName.toLowerCase();
    if (tag === 'helmet' || tag === 'script') return null;
    if (tag === 'sc-if') {
      const v = n.getAttribute('value') || '';
      const m = v.match(SOLE);
      const cond = m ? lookup(m[1], scope) : v;
      return cond ? h(React.Fragment, { key }, renderNodes(Array.from(n.childNodes), scope, key)) : null;
    }
    if (tag === 'sc-for') {
      const m = (n.getAttribute('list') || '').match(SOLE);
      const list = (m && lookup(m[1], scope)) || [];
      const as = n.getAttribute('as') || 'item';
      return h(React.Fragment, { key }, list.map((item, idx) => h(React.Fragment, { key: idx },
        renderNodes(Array.from(n.childNodes), Object.assign({}, scope, { [as]: item, $index: idx }), key + ':' + idx))));
    }
    const props = attrProps(n, scope, key);
    const kids = renderNodes(Array.from(n.childNodes), scope, key);
    const voidTag = /^(input|img|br|hr|meta|link|source|area|col|embed|track|wbr)$/.test(tag);
    return h(n.namespaceURI === 'http://www.w3.org/2000/svg' ? n.tagName : tag, props, voidTag ? undefined : (kids.length ? kids : undefined));
  }

  class DCLogic extends React.Component {
    constructor(props) { super(props); this.state = this.state || {}; }
    renderVals() { return {}; }
  }

  async function mount(url, container, extra) {
    const text = await (await fetch(url)).text();
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const xdc = doc.querySelector('x-dc');
    const helmet = xdc.querySelector('helmet');
    if (helmet) Array.from(helmet.children).forEach((c) => document.head.appendChild(document.importNode(c, true)));
    const code = (doc.querySelector('script[type="text/x-dc"]') || {}).textContent || 'class Component extends DCLogic {}';
    const Logic = new Function('DCLogic', 'React', code + '\nreturn Component;')(DCLogic, React);
    const nodes = Array.from(xdc.childNodes).filter((c) => !(c.nodeType === 1 && c.tagName.toLowerCase() === 'helmet'));
    class Root extends Logic {
      render() { return h(React.Fragment, null, renderNodes(nodes, this.renderVals() || {}, 'r')); }
    }
    const defaults = {};
    try {
      const dp = JSON.parse((doc.querySelector('script[type="text/x-dc"]') || { getAttribute: () => '{}' }).getAttribute('data-props') || '{}');
      Object.keys(dp).forEach((k) => { if (k[0] !== '$' && dp[k] && 'default' in dp[k]) defaults[k] = dp[k].default; });
    } catch (e) {}
    const root = ReactDOM.createRoot(container);
    let current = Object.assign({}, defaults, extra || {});
    root.render(h(Root, current));
    return { setProps(p) { current = Object.assign({}, current, p); root.render(h(Root, current)); } };
  }

  window.DCRuntime = { mount, DCLogic };
})();
