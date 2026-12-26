import {React} from "./react.js";const { useState }=React;
import Chart from './LocalChart.js';
import { useApp, I, IconBtn, Empty, FileIcon, PageHead, tools, clean, unit, ago, api } from './common.js';
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "./react.js";
export function DocRow({
  doc,
  compact = false
}) {
  const {
    modal,
    go,
    me,
    run,
    notify
  } = useApp();
  return /*#__PURE__*/_jsxs("div", {
    className: "docRow",
    children: [/*#__PURE__*/_jsxs("button", {
      className: "docMain",
      onClick: () => modal({
        type: 'view',
        doc
      }),
      children: [/*#__PURE__*/_jsx(FileIcon, {
        kind: doc.kind
      }), /*#__PURE__*/_jsxs("div", {
        className: "min-w-0",
        children: [/*#__PURE__*/_jsx("strong", {
          className: "truncate",
          children: doc.name
        }), /*#__PURE__*/_jsxs("small", {
          children: [doc.subject, " ", /*#__PURE__*/_jsx("span", {
            children: "\xB7"
          }), " ", unit(doc), me.ai && !compact && /*#__PURE__*/_jsxs(_Fragment, {
            children: [" \xB7 ", doc.indexed ? 'Indexed' : 'Keywords only']
          })]
        })]
      })]
    }), /*#__PURE__*/_jsx("span", {
      className: "ago",
      children: ago(doc.created)
    }), me.ai && !doc.indexed && !compact && /*#__PURE__*/_jsx(IconBtn, {
      label: "Retry indexing",
      name: "RefreshCw",
      onClick: () => run(async () => {
        await api('documents/' + doc.id + '/index', {});
        notify('Indexing requested');
      })
    }), /*#__PURE__*/_jsx(IconBtn, {
      name: "MessageSquare",
      label: 'Chat with ' + doc.name,
      onClick: () => go('chat', {
        docs: [doc.id]
      })
    }), /*#__PURE__*/_jsx(IconBtn, {
      name: "Ellipsis",
      label: 'Actions for ' + doc.name,
      onClick: () => modal({
        type: 'actions',
        doc
      })
    })]
  });
}
export function Library() {
  const {
    docs,
    modal
  } = useApp();
  const [q, query] = useState(''),
    [subject, filter] = useState(''),
    [order, sort] = useState('new');
  let filtered = docs.filter(d => (!subject || subject === d.subject) && d.name.toLowerCase().includes(q.toLowerCase()));
  if (order === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (order === 'old') filtered.reverse();
  return /*#__PURE__*/_jsxs(_Fragment, {
    children: [/*#__PURE__*/_jsx(PageHead, {
      title: "My library",
      sub: docs.length + ' document' + (docs.length === 1 ? '' : 's') + ' in your workspace'
    }), /*#__PURE__*/_jsxs("div", {
      className: "panel",
      children: [/*#__PURE__*/_jsxs("div", {
        className: "filters",
        children: [/*#__PURE__*/_jsxs("div", {
          className: "textInput flex-1",
          children: [/*#__PURE__*/_jsx(I, {
            name: "Search",
            size: 17
          }), /*#__PURE__*/_jsx("input", {
            "aria-label": "Filter documents",
            placeholder: "Find a document...",
            value: q,
            onChange: e => query(e.target.value)
          })]
        }), /*#__PURE__*/_jsxs("select", {
          "aria-label": "Filter by subject",
          value: subject,
          onChange: e => filter(e.target.value),
          children: [/*#__PURE__*/_jsx("option", {
            value: "",
            children: "All subjects"
          }), [...new Set(docs.map(d => d.subject))].map(s => /*#__PURE__*/_jsx("option", {
            children: s
          }, s))]
        }), /*#__PURE__*/_jsxs("select", {
          "aria-label": "Sort documents",
          value: order,
          onChange: e => sort(e.target.value),
          children: [/*#__PURE__*/_jsx("option", {
            value: "new",
            children: "Newest first"
          }), /*#__PURE__*/_jsx("option", {
            value: "old",
            children: "Oldest first"
          }), /*#__PURE__*/_jsx("option", {
            value: "name",
            children: "Name A\u2013Z"
          })]
        })]
      }), filtered.map(d => /*#__PURE__*/_jsx(DocRow, {
        doc: d
      }, d.id)), !filtered.length && /*#__PURE__*/_jsx(Empty, {
        icon: "LibraryBig",
        title: docs.length ? 'No matches' : 'Add your first document',
        action: () => modal({
          type: 'upload'
        }),
        button: "Upload material",
        children: docs.length ? 'Try another name or subject.' : 'PDF, DOCX, TXT and Markdown are supported.'
      })]
    })]
  });
}
function Activity() {
  const {
    stats
  } = useApp();
  const [period, change] = useState('recent');
  const days = stats.days.slice(period === 'recent' ? 7 : 0, period === 'recent' ? 14 : 7).map(d => ({
    ...d,
    label: new Date(d.date + 'T12:00:00').toLocaleDateString('en', {
      weekday: 'short'
    })
  }));
  const max = Math.max(4, Math.ceil(Math.max(...days.map(d => d.count)) / 4) * 4);
  return /*#__PURE__*/_jsxs("div", {
    className: "panel activity",
    children: [/*#__PURE__*/_jsxs("div", {
      className: "row",
      children: [/*#__PURE__*/_jsx("h2", {
        children: "Study activity"
      }), /*#__PURE__*/_jsxs("label", {
        className: "range",
        children: [/*#__PURE__*/_jsxs("select", {
          "aria-label": "Activity period",
          value: period,
          onChange: e => change(e.target.value),
          children: [/*#__PURE__*/_jsx("option", {
            value: "recent",
            children: "Last 7 days"
          }), /*#__PURE__*/_jsx("option", {
            value: "older",
            children: "Prior 7 days"
          })]
        }), /*#__PURE__*/_jsx(I, {
          name: "ChevronDown",
          size: 14
        })]
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "chartCaption",
      children: [/*#__PURE__*/_jsx("b", {
        children: days.reduce((s, r) => s + r.count, 0)
      }), " study activities"]
    }), /*#__PURE__*/_jsx(Chart, {
      days: days,
      max: max
    }), /*#__PURE__*/_jsxs("div", {
      className: "streak",
      children: [/*#__PURE__*/_jsx("span", {
        children: /*#__PURE__*/_jsx(I, {
          name: "Flame",
          size: 19,
          fill: "#ffb453",
          stroke: "#ef802d"
        })
      }), /*#__PURE__*/_jsxs("b", {
        children: [stats.streak, "-day streak"]
      }), /*#__PURE__*/_jsx("span", {
        children: stats.streak ? 'Keep it up!' : 'Start today'
      })]
    })]
  });
}
function Recommendation() {
  const {
      go,
      stats,
      docs,
      modal
    } = useApp(),
    weakest = stats.subjects[0];
  const d = docs.find(x => x.id === weakest?.doc) || docs[0];
  if (!d) return null;
  const percent = weakest && Math.round(weakest.score / weakest.total * 100);
  return /*#__PURE__*/_jsxs("div", {
    className: "suggest row gap-3",
    children: [/*#__PURE__*/_jsxs("div", {
      className: "flex items-center gap-3",
      children: [/*#__PURE__*/_jsx("span", {
        className: "tile mint",
        children: /*#__PURE__*/_jsx(I, {
          name: "Lightbulb",
          size: 22
        })
      }), /*#__PURE__*/_jsxs("div", {
        children: [/*#__PURE__*/_jsx("strong", {
          children: weakest ? 'Review ' + weakest.subject : 'Practice ' + clean(d.name)
        }), /*#__PURE__*/_jsx("p", {
          children: weakest ? 'Your lowest subject score is ' + percent + '%. Try a new quiz to reinforce this topic.' : 'Take a quiz to unlock personalized study recommendations.'
        })]
      })]
    }), /*#__PURE__*/_jsxs("button", {
      className: "link",
      onClick: () => modal({
        type: 'make',
        kind: 'quiz',
        doc: d
      }),
      children: ["Start quiz ", /*#__PURE__*/_jsx(I, {
        name: "ArrowRight",
        size: 16
      })]
    })]
  });
}
export function Dashboard() {
  const {
    go,
    modal,
    docs
  } = useApp();
  const [q, query] = useState('');
  return /*#__PURE__*/_jsxs("div", {
    className: "dash",
    children: [/*#__PURE__*/_jsxs("section", {
      className: "hero",
      children: [/*#__PURE__*/_jsx("div", {
        className: "art",
        children: /*#__PURE__*/_jsx("img", {
          src: "/books.png",
          alt: ""
        })
      }), /*#__PURE__*/_jsxs("div", {
        className: "heroCopy",
        children: [/*#__PURE__*/_jsx("h1", {
          children: "What are we learning today?"
        }), /*#__PURE__*/_jsx("p", {
          children: "Ask a question and get answers with citations from your documents."
        }), /*#__PURE__*/_jsxs("form", {
          className: "ask",
          onSubmit: e => {
            e.preventDefault();
            if (!docs.length) modal({
              type: 'upload'
            });else go('chat', {
              question: q.trim()
            });
          },
          children: [/*#__PURE__*/_jsx(I, {
            name: "Sparkles",
            size: 22
          }), /*#__PURE__*/_jsx("input", {
            maxLength: 1600,
            value: q,
            onChange: e => query(e.target.value),
            "aria-label": "Ask your documents",
            placeholder: "Ask anything about your materials..."
          }), /*#__PURE__*/_jsx("button", {
            "aria-label": "Ask CiteBodh AI",
            className: "send",
            children: /*#__PURE__*/_jsx(I, {
              name: "ArrowUp",
              size: 21,
              strokeWidth: 2.2
            })
          })]
        })]
      })]
    }), /*#__PURE__*/_jsxs("section", {
      className: "quick",
      children: [/*#__PURE__*/_jsx("h2", {
        children: "Quick actions"
      }), /*#__PURE__*/_jsx("div", {
        className: "actions",
        children: Object.entries(tools).map(([id, [title, icon, color, subtitle]]) => /*#__PURE__*/_jsxs("button", {
          className: "action",
          onClick: () => modal(docs.length ? {
            type: 'make',
            kind: id
          } : {
            type: 'upload'
          }),
          children: [/*#__PURE__*/_jsx("span", {
            className: 'tile ' + color,
            children: /*#__PURE__*/_jsx(I, {
              name: icon,
              size: 22
            })
          }), /*#__PURE__*/_jsxs("div", {
            children: [/*#__PURE__*/_jsx("strong", {
              children: title
            }), /*#__PURE__*/_jsx("small", {
              children: subtitle
            })]
          }), /*#__PURE__*/_jsx(I, {
            name: "ArrowUpRight",
            size: 16
          })]
        }, id))
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "overview",
      children: [/*#__PURE__*/_jsxs("div", {
        className: "panel recent",
        children: [/*#__PURE__*/_jsxs("div", {
          className: "row",
          children: [/*#__PURE__*/_jsx("h2", {
            children: "Recent documents"
          }), /*#__PURE__*/_jsxs("button", {
            className: "link",
            onClick: () => go('library'),
            children: ["View all ", /*#__PURE__*/_jsx(I, {
              name: "ArrowRight",
              size: 15
            })]
          })]
        }), docs.slice(0, 4).map(doc => /*#__PURE__*/_jsx(DocRow, {
          doc: doc,
          compact: true
        }, doc.id)), !docs.length && /*#__PURE__*/_jsx(Empty, {
          title: "Your library is ready",
          icon: "BookOpen",
          action: () => modal({
            type: 'upload'
          }),
          button: "Upload a document",
          children: "Add study material to start asking questions."
        })]
      }), /*#__PURE__*/_jsx(Activity, {})]
    }), /*#__PURE__*/_jsx(Recommendation, {})]
  });
}
export function Analytics() {
  const {
    stats,
    go,
    docs
  } = useApp();
  return /*#__PURE__*/_jsxs(_Fragment, {
    children: [/*#__PURE__*/_jsx(PageHead, {
      title: "Learning analytics",
      sub: "Track practice results and choose what to review next."
    }), /*#__PURE__*/_jsx("div", {
      className: "actions metrics",
      children: [['Questions asked', stats.totals.chat || 0], ['Quizzes taken', stats.attempts], ['Quiz accuracy', stats.average === null ? '—' : stats.average + '%'], ['Cards learned', stats.cards.known + ' / ' + stats.cards.total]].map(([t, n]) => /*#__PURE__*/_jsxs("div", {
        className: "panel",
        children: [/*#__PURE__*/_jsx("small", {
          children: t
        }), /*#__PURE__*/_jsx("h1", {
          children: n
        })]
      }, t))
    }), /*#__PURE__*/_jsxs("div", {
      className: "overview",
      children: [/*#__PURE__*/_jsxs("section", {
        className: "panel",
        children: [/*#__PURE__*/_jsx("h2", {
          children: "Scores by subject"
        }), stats.subjects.map(s => /*#__PURE__*/_jsxs("div", {
          className: "subject",
          children: [/*#__PURE__*/_jsxs("div", {
            className: "row",
            children: [/*#__PURE__*/_jsx("b", {
              children: s.subject
            }), /*#__PURE__*/_jsxs("small", {
              children: [s.score, " of ", s.total, " correct"]
            })]
          }), /*#__PURE__*/_jsx("div", {
            className: "track",
            children: /*#__PURE__*/_jsx("div", {
              style: {
                width: 100 * s.score / s.total + '%'
              }
            })
          })]
        }, s.subject)), !stats.subjects.length && /*#__PURE__*/_jsx(Empty, {
          icon: "ListChecks",
          title: "No quiz results yet",
          button: "Go to quizzes",
          action: () => go('quiz'),
          children: "Your scores will appear here."
        })]
      }), /*#__PURE__*/_jsx(Activity, {})]
    }), /*#__PURE__*/_jsx(Recommendation, {}), stats.results.length > 0 && /*#__PURE__*/_jsxs("div", {
      className: "panel",
      children: [/*#__PURE__*/_jsx("h2", {
        children: "Recent attempts"
      }), stats.results.map((r, i) => /*#__PURE__*/_jsxs("div", {
        className: "resultLine",
        children: [/*#__PURE__*/_jsx("button", {
          className: "truncate",
          onClick: () => go('quiz', {
            id: r.material
          }),
          children: clean(r.name)
        }), /*#__PURE__*/_jsx("small", {
          children: ago(r.created)
        }), /*#__PURE__*/_jsxs("b", {
          children: [r.score, "/", r.total]
        })]
      }, i))]
    })]
  });
}
