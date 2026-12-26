import {React} from "./react.js";const { useState, useEffect, useRef, useContext }=React;
import icons from './icons.js';
import { jsx as _jsx, jsxs as _jsxs } from "./react.js";
export const Context = React.createContext(null);
export const useApp = () => useContext(Context);
export const labels = {
  home: 'Dashboard',
  library: 'My library',
  chat: 'AI chat',
  notes: 'Study notes',
  quiz: 'Quizzes',
  flashcards: 'Flashcards',
  analytics: 'Analytics',
  profile: 'Settings'
};
export const navIcons = {
  home: 'LayoutDashboard',
  library: 'LibraryBig',
  chat: 'MessageSquareText',
  notes: 'NotebookPen',
  quiz: 'ListChecks',
  flashcards: 'Layers',
  analytics: 'ChartColumnIncreasing',
  profile: 'Settings'
};
export const tools = {
  summary: ['Summarize', 'AlignLeft', 'mint', 'Get a short overview'],
  notes: ['Create notes', 'NotebookPen', 'violet', 'Extract key points'],
  quiz: ['Take a quiz', 'ListChecks', 'orange', 'Test your knowledge'],
  flashcards: ['Flashcards', 'Layers', 'blue', 'Practice recall']
};
export const clean = name => name?.replace(/\.[^.]+$/, '');
export const unit = (doc, n) => doc?.kind === 'pdf' ? n ? 'Page ' + n : doc.pages + ' page' + (doc.pages === 1 ? '' : 's') : n ? 'Section ' + n : doc.pages + ' section' + (doc.pages === 1 ? '' : 's');
export function ago(s) {
  let minutes = Math.max(0, Math.floor((Date.now() - Date.parse(s)) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return minutes + ' min ago';
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago';
  if (minutes < 2880) return 'Yesterday';
  return new Date(s).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  });
}
export async function api(path, body, method) {
  const res = await fetch('/api/' + path, {
    method: method || (body ? 'POST' : 'GET'),
    ...(body instanceof FormData ? {
      body
    } : body ? {
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json'
      }
    } : {})
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !['me', 'login'].includes(path)) window.dispatchEvent(new Event('expired'));
    throw Error(typeof out.detail === 'string' ? out.detail : out.detail?.[0]?.msg || 'Could not complete that request. Please try again.');
  }
  return out;
}
export function I({
  name,
  size = 19,
  ...props
}) {
  return /*#__PURE__*/_jsx("svg", {
    "aria-hidden": "true",
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...props,
    children: icons[name]?.map(([tag, attrs], i) => React.createElement(tag, {
      ...attrs,
      key: i
    }))
  });
}
export function IconBtn({
  name,
  label,
  size = 18,
  ...props
}) {
  return /*#__PURE__*/_jsx("button", {
    type: "button",
    title: label,
    "aria-label": label,
    className: "iconBtn",
    ...props,
    children: /*#__PURE__*/_jsx(I, {
      name: name,
      size: size
    })
  });
}
export function Brand() {
  return /*#__PURE__*/_jsxs("div", {
    className: "brand",
    children: [/*#__PURE__*/_jsx("img", {
      src: "/mark.svg",
      alt: ""
    }), /*#__PURE__*/_jsxs("span", {
      children: ["CiteBodh ", /*#__PURE__*/_jsx("b", {
        children: "AI"
      })]
    })]
  });
}
export function Spin() {
  return /*#__PURE__*/_jsx(I, {
    name: "LoaderCircle",
    className: "spin"
  });
}
export function Empty({
  icon,
  title,
  children,
  action,
  button
}) {
  return /*#__PURE__*/_jsxs("div", {
    className: "empty",
    children: [/*#__PURE__*/_jsx("span", {
      className: "tile mint",
      children: /*#__PURE__*/_jsx(I, {
        name: icon,
        size: 26
      })
    }), /*#__PURE__*/_jsx("h3", {
      children: title
    }), /*#__PURE__*/_jsx("p", {
      children: children
    }), action && /*#__PURE__*/_jsx("button", {
      className: "primary",
      onClick: action,
      children: button
    })]
  });
}
export function Modal({
  title,
  children,
  wide = false,
  close
}) {
  const ref = useRef();
  useEffect(() => {
    let dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return /*#__PURE__*/_jsx("dialog", {
    ref: ref,
    className: wide ? 'wide' : '',
    "aria-label": title,
    onCancel: e => {
      e.preventDefault();
      close();
    },
    onClick: e => {
      if (e.target === ref.current) close();
    },
    children: /*#__PURE__*/_jsxs("div", {
      className: "modalBody",
      children: [/*#__PURE__*/_jsxs("div", {
        className: "row modalHead",
        children: [/*#__PURE__*/_jsx("h2", {
          className: "truncate",
          children: title
        }), /*#__PURE__*/_jsx(IconBtn, {
          label: "Close",
          name: "X",
          onClick: close
        })]
      }), children]
    })
  });
}
export function FileIcon({
  kind
}) {
  return /*#__PURE__*/_jsxs("span", {
    className: 'fileIcon ' + kind,
    children: [/*#__PURE__*/_jsx("svg", {
      width: "26",
      height: "30",
      viewBox: "0 0 26 30",
      fill: "none",
      children: /*#__PURE__*/_jsx("path", {
        d: "M4 18V4Q4 2 6 2H16L23 9V26Q23 28 21 28H6Q4 28 4 26V24M16 2V8Q16 9 17 9H23",
        stroke: "currentColor",
        strokeWidth: "1.6",
        strokeLinejoin: "round"
      })
    }), /*#__PURE__*/_jsx("b", {
      children: kind === 'docx' ? 'DOC' : kind.toUpperCase()
    })]
  });
}
export function Source({
  doc,
  page,
  quote,
  short = false
}) {
  const {
    docs,
    modal
  } = useApp();
  const d = docs.find(x => x.id === doc);
  if (!d) return null;
  return /*#__PURE__*/_jsxs("button", {
    type: "button",
    className: "src",
    title: quote || d.name,
    onClick: () => modal({
      type: 'view',
      doc: d,
      page,
      quote
    }),
    children: [/*#__PURE__*/_jsx(I, {
      name: "BookOpen",
      size: 14
    }), !short && /*#__PURE__*/_jsx("span", {
      className: "truncate",
      children: clean(d.name)
    }), unit(d, page)]
  });
}
export function PageHead({
  title,
  sub,
  children
}) {
  return /*#__PURE__*/_jsxs("div", {
    className: "row pageHead flex-wrap gap-3",
    children: [/*#__PURE__*/_jsxs("div", {
      children: [/*#__PURE__*/_jsx("h1", {
        children: title
      }), /*#__PURE__*/_jsx("p", {
        children: sub
      })]
    }), children]
  });
}
