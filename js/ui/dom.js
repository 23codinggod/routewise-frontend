const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const isSet = (value) => value !== undefined && value !== null && value !== false;

function fill(element, attributes, children) {
  for (const [name, value] of Object.entries(attributes)) {
    if (!isSet(value)) continue;
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, value === true ? '' : value);
  }
  // append turns strings into text nodes, so text from users can never become HTML.
  element.append(...children.flat().filter(isSet));
  return element;
}

export function h(tag, attributes = {}, ...children) {
  return fill(document.createElement(tag), attributes, children);
}

export function svg(tag, attributes = {}, ...children) {
  return fill(document.createElementNS(SVG_NAMESPACE, tag), attributes, children);
}
