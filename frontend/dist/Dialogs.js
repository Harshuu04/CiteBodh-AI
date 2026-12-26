import {React} from "./react.js";const { useState, useRef, useEffect }=React;
import { useApp, api, Modal, FileIcon, I, IconBtn, tools, clean, ago, unit, Spin } from './common.js';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react.js";
export default function Dialogs({
  config
}) {
  const {
    modal,
    history,
    refresh,
    go,
    docs,
    materials
  } = useApp();
  const {
    doc,
    type,
    kind
  } = config;
  const [q, setQ] = useState(''),
    [title, change] = useState(clean(doc?.name) || ''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false);
  const close = () => {
    if (!busy) modal(null);
  };
  const perform = async fn => {
    if (busy) return;
    fail('');
    wait(true);
    try {
      await fn();
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  };
  const props = {
    perform,
    busy,
    close
  };
  let name, body;
  if (type === 'upload') {
    name = 'Upload documents';
    body = /*#__PURE__*/_jsx(Upload, {
      ...props,
      fail: fail
    });
  }
  if (type === 'view') {
    name = doc.name;
    body = /*#__PURE__*/_jsx(Viewer, {
      doc: doc,
      initial: config.page || 1,
      quote: config.quote
    });
  }
  if (type === 'make') {
    name = {
      notes: 'Create study notes',
      summary: 'Summarize a document',
      quiz: 'Create a quiz',
      flashcards: 'Create flashcards'
    }[kind];
    body = /*#__PURE__*/_jsx(Make, {
      kind: kind,
      doc: doc,
      ...props
    });
  }
  if (type === 'confirm') {
    name = config.title;
    body = /*#__PURE__*/_jsxs(_Fragment, {
      children: [/*#__PURE__*/_jsx("p", {
        children: config.detail
      }), /*#__PURE__*/_jsxs("div", {
        className: "foot",
        children: [/*#__PURE__*/_jsx("button", {
          className: "outline",
          onClick: close,
          children: "Cancel"
        }), /*#__PURE__*/_jsx("button", {
          className: "danger",
          disabled: busy,
          onClick: () => perform(async () => {
            await config.action();
            modal(null);
          }),
          children: "Delete"
        })]
      })]
    });
  }
  if (type === 'rename') {
    name = 'Rename document';
    body = /*#__PURE__*/_jsxs("form", {
      onSubmit: e => {
        e.preventDefault();
        perform(async () => {
          await api('documents/' + doc.id, {
            title
          }, 'PATCH');
          await refresh();
          modal(null);
        });
      },
      children: [/*#__PURE__*/_jsxs("label", {
        children: ["Document name", /*#__PURE__*/_jsx("input", {
          autoFocus: true,
          maxLength: 160,
          required: true,
          value: title,
          onChange: e => change(e.target.value)
        })]
      }), /*#__PURE__*/_jsx("div", {
        className: "foot",
        children: /*#__PURE__*/_jsx("button", {
          className: "primary",
          disabled: busy,
          children: "Save changes"
        })
      })]
    });
  }
  if (type === 'actions') {
    name = doc.name;
    body = /*#__PURE__*/_jsxs("div", {
      className: "optionList",
      children: [/*#__PURE__*/_jsxs("button", {
        onClick: () => modal({
          type: 'view',
          doc
        }),
        children: [/*#__PURE__*/_jsx(I, {
          name: "BookOpen"
        }), "Open document"]
      }), /*#__PURE__*/_jsxs("button", {
        onClick: () => go('chat', {
          docs: [doc.id]
        }),
        children: [/*#__PURE__*/_jsx(I, {
          name: "MessageSquareText"
        }), "Ask a question"]
      }), Object.entries(tools).map(([k, [t, icon]]) => /*#__PURE__*/_jsxs("button", {
        onClick: () => modal({
          type: 'make',
          doc,
          kind: k
        }),
        children: [/*#__PURE__*/_jsx(I, {
          name: icon
        }), t]
      }, k)), /*#__PURE__*/_jsx("hr", {}), /*#__PURE__*/_jsxs("button", {
        onClick: () => modal({
          type: 'rename',
          doc
        }),
        children: [/*#__PURE__*/_jsx(I, {
          name: "Pencil"
        }), "Rename"]
      }), /*#__PURE__*/_jsxs("a", {
        href: '/api/documents/' + doc.id + '/file',
        download: true,
        children: [/*#__PURE__*/_jsx(I, {
          name: "Download"
        }), "Download original"]
      }), /*#__PURE__*/_jsxs("button", {
        className: "red",
        onClick: () => modal({
          type: 'confirm',
          title: 'Delete document?',
          detail: 'Deleting ' + doc.name + ' also removes its study sets, scores and conversations that use this source.',
          action: async () => {
            await api('documents/' + doc.id, null, 'DELETE');
            await refresh();
            go('library');
          }
        }),
        children: [/*#__PURE__*/_jsx(I, {
          name: "Trash2"
        }), "Delete"]
      })]
    });
  }
  if (type === 'search' || type === 'history') {
    name = type === 'history' ? 'Chat history' : 'Search workspace';
    const match = txt => txt.toLowerCase().includes(q.toLowerCase()),
      h = history.filter(t => match(t.title)),
      d = type === 'history' ? [] : docs.filter(t => match(t.name + ' ' + t.subject)),
      m = type === 'history' ? [] : materials.filter(t => match(t.title + ' ' + t.kind));
    body = /*#__PURE__*/_jsxs(_Fragment, {
      children: [/*#__PURE__*/_jsxs("div", {
        className: "textInput",
        children: [/*#__PURE__*/_jsx(I, {
          name: "Search",
          size: 18
        }), /*#__PURE__*/_jsx("input", {
          placeholder: type === 'history' ? 'Search conversations...' : 'Search documents, study sets and chats...',
          "aria-label": "Search",
          autoFocus: true,
          value: q,
          onChange: e => setQ(e.target.value)
        })]
      }), /*#__PURE__*/_jsxs("div", {
        className: "optionList searches",
        children: [d.length > 0 && /*#__PURE__*/_jsx("h4", {
          children: "Documents"
        }), d.map(item => /*#__PURE__*/_jsxs("button", {
          onClick: () => modal({
            type: 'view',
            doc: item
          }),
          children: [/*#__PURE__*/_jsx(I, {
            name: "FileText"
          }), /*#__PURE__*/_jsx("span", {
            className: "truncate",
            children: item.name
          })]
        }, item.id)), m.length > 0 && /*#__PURE__*/_jsx("h4", {
          children: "Study sets"
        }), m.map(item => /*#__PURE__*/_jsxs("button", {
          onClick: () => go(item.kind === 'summary' ? 'notes' : item.kind, {
            id: item.id
          }),
          children: [/*#__PURE__*/_jsx(I, {
            name: tools[item.kind][1]
          }), /*#__PURE__*/_jsx("span", {
            className: "truncate",
            children: item.title
          }), /*#__PURE__*/_jsx("small", {
            children: item.kind
          })]
        }, item.id)), h.length > 0 && /*#__PURE__*/_jsx("h4", {
          children: "Conversations"
        }), h.map(t => /*#__PURE__*/_jsxs("div", {
          className: "row",
          children: [/*#__PURE__*/_jsxs("button", {
            className: "flex-1 min-w-0",
            onClick: () => go('chat', {
              id: t.id
            }),
            children: [/*#__PURE__*/_jsx(I, {
              name: "MessageSquare"
            }), /*#__PURE__*/_jsx("span", {
              className: "truncate",
              children: t.title
            }), /*#__PURE__*/_jsx("small", {
              children: ago(t.updated)
            })]
          }), /*#__PURE__*/_jsx(IconBtn, {
            name: "Trash2",
            label: "Delete conversation",
            onClick: () => modal({
              type: 'confirm',
              title: 'Delete conversation?',
              detail: 'This will permanently delete this conversation and its citations.',
              action: async () => {
                await api('history/' + t.id, null, 'DELETE');
                await refresh();
                if (config.active === t.id) go('chat');
              }
            })
          })]
        }, t.id)), !h.length && !d.length && !m.length && /*#__PURE__*/_jsx("p", {
          children: q ? 'No results.' : 'Nothing here yet.'
        })]
      })]
    });
  }
  return /*#__PURE__*/_jsxs(Modal, {
    title: name,
    close: close,
    wide: type === 'view',
    children: [body, error && /*#__PURE__*/_jsx("p", {
      className: "error",
      role: "alert",
      children: error
    })]
  });
}
function Upload({
  busy,
  close,
  perform,
  fail
}) {
  const {
    refresh,
    modal,
    notify,
    go,
    docs,
    me
  } = useApp();
  const [files, load] = useState([]),
    [subject, change] = useState(''),
    [drag, over] = useState(false),
    [progress, status] = useState('');
  const input = useRef();
  function add(items) {
    over(false);
    load(old => [...old, ...Array.from(items)]);
    fail('');
  }
  async function upload() {
    let left = [...files],
      skipped = 0;
    try {
      for (const file of files) {
        if (file.size > 25 * 1024 * 1024) throw Error(file.name + ' is larger than 25 MB.');
        status('Reading ' + file.name + '…');
        let data = new FormData();
        data.append('file', file);
        data.append('subject', subject.trim() || 'General');
        const result = await api('upload', data);
        skipped += result.blank_pages;
        left = left.slice(1);
        load(left);
      }
    } finally {
      await refresh();
      status('');
    }
    modal(null);
    go('library');
    notify(skipped ? skipped + ' blank or unreadable pages skipped.' : 'Added to your library');
  }
  return /*#__PURE__*/_jsxs(_Fragment, {
    children: [/*#__PURE__*/_jsx("p", {
      children: "Upload a textbook, lecture slides or class notes."
    }), /*#__PURE__*/_jsx("input", {
      ref: input,
      type: "file",
      hidden: true,
      multiple: true,
      accept: ".txt,.md,.pdf,.docx",
      onChange: e => {
        add(e.target.files);
        e.target.value = '';
      }
    }), /*#__PURE__*/_jsxs("button", {
      type: "button",
      className: 'drop ' + (drag ? 'drag' : ''),
      disabled: busy,
      onClick: () => input.current.click(),
      onDragOver: e => {
        e.preventDefault();
        over(true);
      },
      onDragLeave: () => over(false),
      onDrop: e => {
        e.preventDefault();
        if (!busy) add(e.dataTransfer.files);
      },
      children: [/*#__PURE__*/_jsx(I, {
        name: "CloudUpload",
        size: 32
      }), /*#__PURE__*/_jsx("strong", {
        children: "Click to browse or drop files here"
      }), /*#__PURE__*/_jsx("small", {
        children: "PDF, DOCX, TXT or MD \xB7 25 MB per file"
      })]
    }), files.map((file, i) => /*#__PURE__*/_jsxs("div", {
      className: "row gap-2",
      children: [/*#__PURE__*/_jsx("span", {
        className: "truncate",
        children: file.name
      }), /*#__PURE__*/_jsx(IconBtn, {
        label: "Remove file",
        name: "X",
        disabled: busy,
        onClick: () => load(files.filter((_, j) => i !== j))
      })]
    }, i)), /*#__PURE__*/_jsxs("label", {
      children: ["Subject", /*#__PURE__*/_jsx("input", {
        list: "subjects",
        placeholder: "General",
        maxLength: 60,
        value: subject,
        onChange: e => change(e.target.value)
      }), /*#__PURE__*/_jsx("datalist", {
        id: "subjects",
        children: [...new Set(docs.map(d => d.subject))].map(s => /*#__PURE__*/_jsx("option", {
          children: s
        }, s))
      })]
    }), me.demo === 1 && /*#__PURE__*/_jsx("p", {
      className: "hint",
      children: "This demo is temporary. Create an account before uploading personal files."
    }), progress && /*#__PURE__*/_jsx("p", {
      className: "hint",
      children: progress
    }), /*#__PURE__*/_jsxs("div", {
      className: "foot",
      children: [/*#__PURE__*/_jsx("button", {
        className: "outline",
        onClick: close,
        children: "Cancel"
      }), /*#__PURE__*/_jsxs("button", {
        className: "primary",
        disabled: !files.length || busy,
        onClick: () => perform(upload),
        children: [busy ? /*#__PURE__*/_jsx(Spin, {}) : /*#__PURE__*/_jsx(I, {
          name: "Upload",
          size: 16
        }), "Upload", files.length > 1 ? ' ' + files.length + ' files' : '']
      })]
    })]
  });
}
function Make({
  doc,
  kind,
  perform,
  busy,
  close
}) {
  const {
      docs,
      go,
      refresh
    } = useApp(),
    [id, select] = useState(doc?.id || docs[0].id),
    [count, qty] = useState(5),
    [difficulty, level] = useState('Standard');
  const practice = ['quiz', 'flashcards'].includes(kind);
  async function create() {
    const set = await api(kind === 'notes' ? 'summary' : kind, {
      document_id: id,
      detailed: kind === 'notes',
      count,
      difficulty
    });
    await refresh();
    go(kind === 'summary' ? 'notes' : kind, {
      set
    });
  }
  return /*#__PURE__*/_jsxs("form", {
    onSubmit: e => {
      e.preventDefault();
      perform(create);
    },
    children: [/*#__PURE__*/_jsxs("label", {
      children: ["Source document", /*#__PURE__*/_jsx("select", {
        value: id,
        onChange: e => select(e.target.value),
        children: docs.map(d => /*#__PURE__*/_jsx("option", {
          value: d.id,
          children: d.name
        }, d.id))
      })]
    }), practice && /*#__PURE__*/_jsxs("label", {
      children: ["Number of ", kind === 'quiz' ? 'questions' : 'cards', /*#__PURE__*/_jsx("select", {
        value: count,
        onChange: e => qty(+e.target.value),
        children: [3, 5, 10, 15, 20].map(n => /*#__PURE__*/_jsx("option", {
          children: n
        }, n))
      })]
    }), kind === 'quiz' && /*#__PURE__*/_jsxs("label", {
      children: ["Difficulty", /*#__PURE__*/_jsx("select", {
        value: difficulty,
        onChange: e => level(e.target.value),
        children: ['Easy', 'Standard', 'Hard'].map(v => /*#__PURE__*/_jsx("option", {
          children: v
        }, v))
      })]
    }), /*#__PURE__*/_jsx("p", {
      className: "hint",
      children: practice ? 'Uses exact passages with missing terms. Short documents may produce fewer items.' : 'Extracts ' + (kind === 'summary' ? 'up to four central sentences' : 'up to twelve key points') + ' with links to the source. You can edit and export the result.'
    }), /*#__PURE__*/_jsxs("div", {
      className: "foot",
      children: [/*#__PURE__*/_jsx("button", {
        className: "outline",
        type: "button",
        onClick: close,
        children: "Cancel"
      }), /*#__PURE__*/_jsxs("button", {
        className: "primary",
        disabled: busy,
        children: [busy ? /*#__PURE__*/_jsx(Spin, {}) : /*#__PURE__*/_jsx(I, {
          name: "Sparkles",
          size: 16
        }), "Generate"]
      })]
    })]
  });
}
function Viewer({
  doc,
  initial,
  quote
}) {
  const {
    go
  } = useApp();
  const [page, jump] = useState(initial),
    [text, show] = useState(''),
    [reading, mode] = useState(doc.kind !== 'pdf'),
    [bad, err] = useState(false);
  useEffect(() => {
    let live = true;
    err(false);
    show('');
    if (reading) api('documents/' + doc.id + '/pages/' + page).then(r => {
      if (live) show(r.text || 'No text on this page.');
    }).catch(e => {
      if (live) show(e.message);
    });
    return () => {
      live = false;
    };
  }, [page, reading]);
  return /*#__PURE__*/_jsxs(_Fragment, {
    children: [/*#__PURE__*/_jsxs("div", {
      className: "row viewControls gap-2 flex-wrap",
      children: [/*#__PURE__*/_jsxs("div", {
        className: "flex items-center gap-2",
        children: [/*#__PURE__*/_jsx(IconBtn, {
          name: "ChevronLeft",
          label: "Previous page",
          disabled: page <= 1,
          onClick: () => jump(page - 1)
        }), unit(doc, page), " of ", doc.pages, /*#__PURE__*/_jsx(IconBtn, {
          name: "ChevronRight",
          label: "Next page",
          disabled: page >= doc.pages,
          onClick: () => jump(page + 1)
        })]
      }), /*#__PURE__*/_jsxs("div", {
        className: "flex items-center gap-2",
        children: [doc.kind === 'pdf' && /*#__PURE__*/_jsx("button", {
          className: "outline",
          onClick: () => mode(!reading),
          children: reading ? 'View PDF' : 'Read text'
        }), /*#__PURE__*/_jsx("a", {
          className: "iconBtn",
          title: "Download original",
          href: '/api/documents/' + doc.id + '/file',
          download: true,
          children: /*#__PURE__*/_jsx(I, {
            name: "Download"
          })
        }), /*#__PURE__*/_jsx("button", {
          className: "primary",
          onClick: () => go('chat', {
            docs: [doc.id]
          }),
          children: "Ask AI"
        })]
      })]
    }), initial === page && quote && /*#__PURE__*/_jsx("blockquote", {
      children: quote
    }), /*#__PURE__*/_jsx("div", {
      className: "paper",
      children: reading ? /*#__PURE__*/_jsx("article", {
        children: text
      }) : bad ? /*#__PURE__*/_jsx("p", {
        children: "This page could not be rendered. Choose Read text or download the original."
      }) : /*#__PURE__*/_jsx("img", {
        alt: unit(doc, page),
        onError: () => err(true),
        src: '/api/documents/' + doc.id + '/pages/' + page + '?image=true'
      })
    }, page)]
  });
}
