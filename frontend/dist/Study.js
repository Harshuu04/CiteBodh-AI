import {React} from "./react.js";const { useState, useEffect }=React;
import { useApp, api, I, IconBtn, Source, ago, labels, tools, Empty, Spin, PageHead } from './common.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react.js";
export default function Study() {
  const {
    route,
    go,
    materials,
    docs,
    modal,
    run,
    refresh
  } = useApp();
  const kind = route.page;
  const [set, open] = useState(route.set);
  const list = materials.filter(m => m.kind === kind || kind === 'notes' && m.kind === 'summary');
  useEffect(() => {
    if (!set && route.id) run(async () => open(await api('materials/' + route.id)));
  }, []);
  const create = k => modal(docs.length ? {
    type: 'make',
    kind: k
  } : {
    type: 'upload'
  });
  if (!set && route.id) return /*#__PURE__*/_jsx(Spin, {});
  if (!set) return /*#__PURE__*/_jsxs(_Fragment, {
    children: [/*#__PURE__*/_jsx(PageHead, {
      title: labels[kind],
      sub: {
        notes: 'Save key points and short summaries from your reading.',
        quiz: 'Practice with multiple-choice questions from your documents.',
        flashcards: 'Flip a card and mark what you remember.'
      }[kind],
      children: /*#__PURE__*/_jsxs("div", {
        className: "flex gap-2 flex-wrap",
        children: [kind === 'notes' && /*#__PURE__*/_jsx("button", {
          className: "outline",
          onClick: () => create('summary'),
          children: "Summarize"
        }), /*#__PURE__*/_jsxs("button", {
          className: "primary",
          onClick: () => create(kind),
          children: [/*#__PURE__*/_jsx(I, {
            name: "Plus",
            size: 17
          }), kind === 'quiz' ? 'New quiz' : kind === 'notes' ? 'Create notes' : 'New deck']
        })]
      })
    }), /*#__PURE__*/_jsxs("div", {
      className: "panel",
      children: [!list.length && /*#__PURE__*/_jsx(Empty, {
        icon: tools[kind][1],
        title: 'No ' + labels[kind].toLowerCase() + ' yet',
        button: docs.length ? 'Choose a document' : 'Upload material',
        action: () => create(kind),
        children: "Start with a document from your library."
      }), list.map(m => /*#__PURE__*/_jsxs("div", {
        className: "docRow",
        children: [/*#__PURE__*/_jsxs("button", {
          className: "docMain",
          onClick: () => go(kind, {
            id: m.id
          }),
          children: [/*#__PURE__*/_jsx("span", {
            className: 'tile ' + tools[m.kind][2],
            children: /*#__PURE__*/_jsx(I, {
              name: tools[m.kind][1]
            })
          }), /*#__PURE__*/_jsxs("div", {
            className: "min-w-0",
            children: [/*#__PURE__*/_jsx("strong", {
              className: "truncate",
              children: m.title
            }), /*#__PURE__*/_jsxs("small", {
              children: [m.kind === 'summary' ? 'Summary' : m.kind === 'quiz' ? 'Practice quiz' : labels[kind], " \xB7 ", ago(m.created)]
            })]
          })]
        }), /*#__PURE__*/_jsx(IconBtn, {
          label: "Delete study set",
          name: "Trash2",
          onClick: () => modal({
            type: 'confirm',
            title: 'Delete this study set?',
            detail: 'This also removes its saved results and reviews.',
            action: async () => {
              await api('materials/' + m.id, null, 'DELETE');
              await refresh();
            }
          })
        }), /*#__PURE__*/_jsx(IconBtn, {
          label: "Open study set",
          name: "ChevronRight",
          onClick: () => go(kind, {
            id: m.id
          })
        })]
      }, m.id))]
    })]
  });
  return /*#__PURE__*/_jsxs("div", {
    className: "study",
    children: [/*#__PURE__*/_jsxs("button", {
      className: "link",
      onClick: () => go(kind),
      children: [/*#__PURE__*/_jsx(I, {
        name: "ArrowLeft",
        size: 16
      }), labels[kind]]
    }), /*#__PURE__*/_jsx(PageHead, {
      title: set.title,
      sub: set.subject + ' · ' + (set.kind === 'summary' ? 'Summary' : kind === 'quiz' ? set.difficulty + ' quiz' : labels[kind])
    }), kind === 'notes' ? /*#__PURE__*/_jsx(Notes, {
      set: set,
      open: open
    }) : kind === 'quiz' ? /*#__PURE__*/_jsx(Quiz, {
      set: set
    }) : /*#__PURE__*/_jsx(Cards, {
      set: set
    })]
  });
}
function Notes({
  set,
  open
}) {
  const {
    run,
    notify
  } = useApp();
  const [editing, edit] = useState(false),
    [texts, change] = useState(set.items.map(i => i.text));
  function download() {
    const blob = new Blob(['# ' + set.title + '\n\n' + set.items.map(i => '- ' + i.text + ' (' + set.name + ', p./sec. ' + i.page + ')').join('\n\n')], {
      type: 'text/markdown'
    });
    const a = document.createElement('a');
    a.download = set.title + '.md';
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function save() {
    run(async () => {
      open(await api('materials/' + set.id, {
        texts
      }, 'PATCH'));
      edit(false);
      notify('Changes saved');
    });
  }
  return /*#__PURE__*/_jsxs("section", {
    className: "panel",
    children: [/*#__PURE__*/_jsxs("div", {
      className: "row flex-wrap gap-2",
      children: [/*#__PURE__*/_jsxs("h2", {
        children: [set.kind === 'summary' ? 'Overview' : 'Key points', set.edited && /*#__PURE__*/_jsx("small", {
          children: " \xB7 Edited"
        })]
      }), /*#__PURE__*/_jsx("div", {
        className: "flex gap-2",
        children: editing ? /*#__PURE__*/_jsxs(_Fragment, {
          children: [/*#__PURE__*/_jsx("button", {
            className: "outline",
            onClick: () => {
              edit(false);
              change(set.items.map(i => i.text));
            },
            children: "Cancel"
          }), /*#__PURE__*/_jsx("button", {
            className: "primary",
            onClick: save,
            children: "Save"
          })]
        }) : /*#__PURE__*/_jsxs(_Fragment, {
          children: [/*#__PURE__*/_jsxs("button", {
            className: "outline",
            onClick: () => edit(true),
            children: [/*#__PURE__*/_jsx(I, {
              name: "Pencil",
              size: 15
            }), "Edit"]
          }), /*#__PURE__*/_jsxs("button", {
            className: "outline",
            onClick: download,
            children: [/*#__PURE__*/_jsx(I, {
              name: "Download",
              size: 15
            }), "Export"]
          })]
        })
      })]
    }), set.items.map((item, i) => /*#__PURE__*/_jsxs("div", {
      className: "note",
      children: [/*#__PURE__*/_jsx("b", {
        children: i + 1
      }), /*#__PURE__*/_jsxs("div", {
        className: "flex-1 min-w-0",
        children: [editing ? /*#__PURE__*/_jsx("textarea", {
          "aria-label": 'Note ' + (i + 1),
          maxLength: 5000,
          value: texts[i],
          onChange: e => change(texts.map((t, j) => i === j ? e.target.value : t))
        }) : item.text, " ", /*#__PURE__*/_jsx(Source, {
          doc: set.doc,
          page: item.page,
          short: true
        })]
      })]
    }, i))]
  });
}
function Quiz({
  set
}) {
  const {
    go,
    run,
    refresh
  } = useApp();
  const [at, jump] = useState(0),
    [choices, choose] = useState(set.items.map(() => -1)),
    [result, score] = useState(null),
    [busy, wait] = useState(false);
  const n = set.items.length,
    q = set.items[at];
  function submit() {
    wait(true);
    run(async () => {
      try {
        score(await api('quiz/' + set.id + '/submit', {
          choices
        }));
        await refresh();
      } finally {
        wait(false);
      }
    });
  }
  if (result) return /*#__PURE__*/_jsxs("section", {
    className: "panel",
    children: [/*#__PURE__*/_jsxs("div", {
      className: "row flex-wrap gap-3",
      children: [/*#__PURE__*/_jsxs("h2", {
        children: ["Score \xB7 ", result.score, "/", n, " (", Math.round(result.score / n * 100), "%)"]
      }), /*#__PURE__*/_jsxs("div", {
        className: "flex gap-2",
        children: [/*#__PURE__*/_jsx("button", {
          className: "outline",
          onClick: () => go('quiz', {
            id: set.id
          }),
          children: "Try again"
        }), /*#__PURE__*/_jsx("button", {
          className: "primary",
          onClick: () => go('analytics'),
          children: "View analytics"
        })]
      })]
    }), result.items.map((item, i) => /*#__PURE__*/_jsxs("div", {
      className: "note",
      children: [/*#__PURE__*/_jsx(I, {
        name: choices[i] === item.correct ? 'CircleCheck' : 'CircleX',
        color: choices[i] === item.correct ? 'green' : '#c24d42'
      }), /*#__PURE__*/_jsxs("div", {
        children: [/*#__PURE__*/_jsx("strong", {
          children: item.prompt
        }), /*#__PURE__*/_jsxs("p", {
          children: ["Your answer ", /*#__PURE__*/_jsx("b", {
            children: item.options[choices[i]]
          }), " \xB7 Correct answer ", /*#__PURE__*/_jsx("b", {
            children: item.answer
          })]
        }), /*#__PURE__*/_jsxs("div", {
          children: [item.explanation, " ", /*#__PURE__*/_jsx(Source, {
            doc: set.doc,
            page: item.page,
            short: true
          })]
        })]
      })]
    }, i))]
  });
  return /*#__PURE__*/_jsxs("section", {
    className: "panel exercise",
    children: [/*#__PURE__*/_jsxs("small", {
      children: ["Question ", at + 1, " of ", n, " \xB7 Complete the passage"]
    }), /*#__PURE__*/_jsx("div", {
      className: "track",
      children: /*#__PURE__*/_jsx("div", {
        style: {
          width: (at + 1) / n * 100 + '%'
        }
      })
    }), /*#__PURE__*/_jsx("h2", {
      children: q.prompt
    }), q.options.map((o, i) => /*#__PURE__*/_jsxs("button", {
      "aria-pressed": choices[at] === i,
      className: 'option ' + (choices[at] === i ? 'picked' : ''),
      onClick: () => choose(choices.map((a, j) => j === at ? i : a)),
      children: [/*#__PURE__*/_jsx("b", {
        children: 'ABCD'[i]
      }), o]
    }, o)), /*#__PURE__*/_jsxs("div", {
      className: "row",
      children: [/*#__PURE__*/_jsx("button", {
        className: "outline",
        disabled: !at || busy,
        onClick: () => jump(at - 1),
        children: "Previous"
      }), at < n - 1 ? /*#__PURE__*/_jsx("button", {
        className: "primary",
        disabled: choices[at] === -1,
        onClick: () => jump(at + 1),
        children: "Next question"
      }) : /*#__PURE__*/_jsx("button", {
        className: "primary",
        disabled: busy || choices.includes(-1),
        onClick: submit,
        children: "Submit quiz"
      })]
    })]
  });
}
function Cards({
  set
}) {
  const {
    run,
    refresh
  } = useApp();
  const [at, index] = useState(0),
    [flipped, flip] = useState(false),
    [known, mark] = useState(set.known || {}),
    [busy, wait] = useState(false);
  const n = set.items.length,
    item = set.items[at],
    learned = Object.values(known).filter(Boolean).length;
  function jump(i) {
    index(i);
    flip(false);
  }
  function review(value) {
    wait(true);
    run(async () => {
      try {
        await api('flashcards/' + set.id + '/review', {
          pos: at,
          known: value
        });
        mark({
          ...known,
          [at]: Number(value)
        });
        jump(at + 1);
        await refresh();
      } finally {
        wait(false);
      }
    });
  }
  if (at >= n) return /*#__PURE__*/_jsx("div", {
    className: "panel",
    children: /*#__PURE__*/_jsx(Empty, {
      icon: "Trophy",
      title: learned + ' of ' + n + ' cards learned',
      button: "Review again",
      action: () => jump(0),
      children: "Review the deck again any time."
    })
  });
  return /*#__PURE__*/_jsxs("div", {
    className: "panel exercise",
    children: [/*#__PURE__*/_jsxs("div", {
      className: "row",
      children: [/*#__PURE__*/_jsxs("span", {
        children: ["Card ", at + 1, " of ", n]
      }), /*#__PURE__*/_jsxs("small", {
        children: [learned, " learned"]
      })]
    }), /*#__PURE__*/_jsxs("button", {
      className: 'flip ' + (flipped ? 'back' : ''),
      onClick: () => flip(!flipped),
      children: [/*#__PURE__*/_jsx("small", {
        children: flipped ? 'Answer' : 'Fill in the blank'
      }), /*#__PURE__*/_jsx("h2", {
        children: flipped ? item.answer : item.prompt
      }), flipped && /*#__PURE__*/_jsx("p", {
        children: item.explanation
      }), /*#__PURE__*/_jsx("small", {
        children: "Click to flip"
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "row flex-wrap gap-2",
      children: [/*#__PURE__*/_jsx("button", {
        className: "outline",
        disabled: !at || busy,
        onClick: () => jump(at - 1),
        children: "Previous"
      }), flipped ? /*#__PURE__*/_jsxs(_Fragment, {
        children: [/*#__PURE__*/_jsx(Source, {
          doc: set.doc,
          page: item.page,
          short: true
        }), /*#__PURE__*/_jsxs("div", {
          className: "flex gap-2",
          children: [/*#__PURE__*/_jsx("button", {
            className: "outline",
            disabled: busy,
            onClick: () => review(false),
            children: "Review again"
          }), /*#__PURE__*/_jsx("button", {
            className: "primary",
            disabled: busy,
            onClick: () => review(true),
            children: "Got it"
          })]
        })]
      }) : /*#__PURE__*/_jsx("button", {
        className: "primary",
        onClick: () => flip(true),
        children: "Show answer"
      })]
    })]
  });
}
