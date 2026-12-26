import {React} from "./react.js";const { useState, useEffect, useRef }=React;
import { useApp, api, I, IconBtn, Source, clean, Empty, Spin } from './common.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react.js";
export default function Chat() {
  const {
    route,
    me,
    docs,
    history,
    go,
    modal,
    refresh,
    run,
    notify
  } = useApp();
  const [thread, setThread] = useState(null),
    [q, query] = useState(''),
    [scope, select] = useState(route.docs || []);
  const [style, format] = useState('Standard'),
    [language, translate] = useState(me.language);
  const [pending, send] = useState(''),
    [error, fail] = useState(''),
    [choosing, choose] = useState(false);
  const end = useRef(),
    init = useRef(false),
    input = useRef();
  const selected = docs.filter(d => scope.includes(d.id)),
    active = thread?.id || route.id;
  const load = async id => {
    const t = await api('history/' + id);
    setThread(t);
    select(t.scope);
  };
  async function ask(question) {
    if (!question || pending) return;
    fail('');
    query('');
    send(question);
    try {
      const out = await api('chat', {
        question,
        documents: scope,
        thread: active,
        style,
        language
      });
      await load(out.thread);
      await refresh();
    } catch (e) {
      fail(e.message);
      query(question);
    } finally {
      send('');
    }
  }
  useEffect(() => {
    if (init.current) return;
    init.current = true;
    if (route.id) run(() => load(route.id));else if (route.question) ask(route.question);else input.current?.focus();
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({
      block: 'nearest'
    });
  }, [thread, pending]);
  if (!docs.length) return /*#__PURE__*/_jsx("div", {
    className: "panel",
    children: /*#__PURE__*/_jsx(Empty, {
      title: "Start a conversation",
      icon: "MessageSquareText",
      button: "Upload material",
      action: () => modal({
        type: 'upload'
      }),
      children: "Add a source so CiteBodh can answer with evidence."
    })
  });
  function historyDialog() {
    modal({
      type: 'history',
      active
    });
  }
  return /*#__PURE__*/_jsxs("div", {
    className: "chat",
    children: [/*#__PURE__*/_jsxs("div", {
      className: "row chatHead gap-2",
      children: [/*#__PURE__*/_jsx("h2", {
        className: "truncate",
        children: thread?.title || 'New conversation'
      }), /*#__PURE__*/_jsxs("div", {
        className: "flex gap-2",
        children: [/*#__PURE__*/_jsxs("button", {
          className: "outline",
          onClick: historyDialog,
          children: [/*#__PURE__*/_jsx(I, {
            name: "History",
            size: 16
          }), "History"]
        }), /*#__PURE__*/_jsxs("button", {
          className: "primary",
          onClick: () => go('chat'),
          children: [/*#__PURE__*/_jsx(I, {
            name: "Plus",
            size: 17
          }), "New chat"]
        })]
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "chatOptions",
      children: [/*#__PURE__*/_jsxs("button", {
        className: "chip",
        disabled: !!active || !!pending,
        onClick: () => choose(!choosing),
        title: active ? 'Start a new chat to change documents' : 'Choose sources',
        children: [/*#__PURE__*/_jsx(I, {
          name: "LibraryBig",
          size: 16
        }), /*#__PURE__*/_jsx("span", {
          className: "truncate",
          children: selected.length === 1 ? clean(selected[0].name) : scope.length ? scope.length + ' documents' : 'All documents'
        }), !active && /*#__PURE__*/_jsx(I, {
          name: "ChevronDown",
          size: 15
        })]
      }), /*#__PURE__*/_jsxs("select", {
        "aria-label": "Answer style",
        value: style,
        onChange: e => format(e.target.value),
        children: [/*#__PURE__*/_jsx("option", {
          value: "Standard",
          children: "Standard answer"
        }), /*#__PURE__*/_jsx("option", {
          value: "Concise",
          children: "Concise answer"
        }), /*#__PURE__*/_jsx("option", {
          value: "Exam",
          children: "Exam answer"
        })]
      }), me.ai && /*#__PURE__*/_jsx("select", {
        "aria-label": "Answer language",
        value: language,
        onChange: e => translate(e.target.value),
        children: me.languages.map(l => /*#__PURE__*/_jsx("option", {
          children: l
        }, l))
      })]
    }), choosing && /*#__PURE__*/_jsxs("div", {
      className: "sources panel",
      children: [/*#__PURE__*/_jsxs("label", {
        children: [/*#__PURE__*/_jsx("input", {
          type: "checkbox",
          checked: !scope.length,
          onChange: () => select([])
        }), "All documents"]
      }), docs.map(d => /*#__PURE__*/_jsxs("label", {
        children: [/*#__PURE__*/_jsx("input", {
          type: "checkbox",
          checked: scope.includes(d.id),
          onChange: e => select(e.target.checked ? [...scope, d.id] : scope.filter(id => d.id !== id))
        }), d.name]
      }, d.id)), /*#__PURE__*/_jsx("button", {
        className: "primary",
        onClick: () => choose(false),
        children: "Done"
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "thread",
      children: [!active && !pending && /*#__PURE__*/_jsxs("div", {
        className: "intro",
        children: [/*#__PURE__*/_jsx("span", {
          className: "tile mint",
          children: /*#__PURE__*/_jsx(I, {
            name: "Sparkles",
            size: 25
          })
        }), /*#__PURE__*/_jsx("h1", {
          children: "Ask your study materials"
        }), /*#__PURE__*/_jsx("p", {
          children: "Each citation opens the supporting passage in its source."
        }), /*#__PURE__*/_jsx("div", {
          className: "suggestions",
          children: [...(me.demo && !scope.length && docs.some(d => d.name.startsWith('Machine Learning')) ? ['What is overfitting?', 'How does gradient descent work?'] : []), 'Summarize the key points'].map(t => /*#__PURE__*/_jsxs("button", {
            className: "outline",
            onClick: () => ask(t),
            children: [t, /*#__PURE__*/_jsx(I, {
              name: "ArrowUpRight",
              size: 16
            })]
          }, t))
        })]
      }), thread?.messages.map(m => m.role === 'user' ? /*#__PURE__*/_jsx("div", {
        className: "bubble",
        children: m.body
      }, m.id) : /*#__PURE__*/_jsxs("article", {
        className: "answer",
        children: [/*#__PURE__*/_jsxs("div", {
          className: "byline",
          children: [/*#__PURE__*/_jsx("img", {
            src: "/mark.svg",
            width: "24",
            alt: ""
          }), " CiteBodh AI ", /*#__PURE__*/_jsx("small", {
            children: m.engine
          }), /*#__PURE__*/_jsx(IconBtn, {
            label: "Copy answer",
            name: "Copy",
            size: 15,
            onClick: () => run(async () => {
              await navigator.clipboard.writeText(m.body);
              notify('Copied answer');
            })
          })]
        }), m.body.split('\n\n').map((line, i) => /*#__PURE__*/_jsxs("p", {
          children: [line, " ", m.citations[i] && /*#__PURE__*/_jsx(Source, {
            ...m.citations[i]
          })]
        }, i))]
      }, m.id)), pending && /*#__PURE__*/_jsxs(_Fragment, {
        children: [/*#__PURE__*/_jsx("div", {
          className: "bubble",
          children: pending
        }), /*#__PURE__*/_jsxs("div", {
          className: "byline",
          children: [/*#__PURE__*/_jsx(Spin, {}), " Reading selected sources\u2026"]
        })]
      }), error && /*#__PURE__*/_jsx("p", {
        className: "error",
        children: error
      }), /*#__PURE__*/_jsx("div", {
        ref: end
      })]
    }), /*#__PURE__*/_jsxs("form", {
      className: "composer",
      onSubmit: e => {
        e.preventDefault();
        ask(q.trim());
      },
      children: [/*#__PURE__*/_jsxs("div", {
        className: "ask",
        children: [/*#__PURE__*/_jsx(I, {
          name: "Sparkles",
          size: 21
        }), /*#__PURE__*/_jsx("input", {
          ref: input,
          maxLength: 1600,
          placeholder: "Ask a question...",
          "aria-label": "Your question",
          value: q,
          onChange: e => query(e.target.value)
        }), /*#__PURE__*/_jsx("button", {
          className: "send",
          disabled: !!pending || !q.trim(),
          "aria-label": "Send question",
          children: /*#__PURE__*/_jsx(I, {
            name: "ArrowUp",
            size: 20
          })
        })]
      }), /*#__PURE__*/_jsx("small", {
        children: me.ai ? 'Check claims against the linked sources. If the model is unavailable, source excerpts appear instead.' : 'Local mode returns excerpts in the original language. Enable Ollama for generated and translated answers.'
      })]
    })]
  });
}
