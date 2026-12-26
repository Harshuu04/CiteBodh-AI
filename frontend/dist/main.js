import {React} from "./react.js";const { useState, useEffect, useRef }=React;
import { createRoot } from "./react.js";
import { Context, useApp, api, Brand, IconBtn, I, Spin, labels, navIcons, PageHead } from './common.js';
import { Dashboard, Library, Analytics } from './Dashboard.js';
import Chat from './Chat.js';
import Dialogs from './Dialogs.js';
import Study from './Study.js';

import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "./react.js";
function Auth({
  mode,
  start,
  demo,
  back,
  onSuccess
}) {
  const [name, change] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false);
  const signup = mode === 'register';
  async function enter(action) {
    wait(true);
    fail('');
    try {
      await api(action, action === 'demo' ? {} : {
        name,
        email,
        password
      });
      await onSuccess();
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return /*#__PURE__*/_jsxs("div", {
    className: "auth",
    children: [/*#__PURE__*/_jsxs("header", {
      children: [/*#__PURE__*/_jsx(Brand, {}), back && /*#__PURE__*/_jsxs("button", {
        className: "link",
        onClick: back,
        children: [/*#__PURE__*/_jsx(I, {
          name: "ArrowLeft",
          size: 16
        }), "Back to demo"]
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "authMain",
      children: [/*#__PURE__*/_jsxs("section", {
        children: [/*#__PURE__*/_jsx("img", {
          src: "/books.png",
          alt: ""
        }), /*#__PURE__*/_jsx("h1", {
          children: "Study with the source in sight."
        }), /*#__PURE__*/_jsx("p", {
          children: "Ask questions across your reading, check the original pages and turn your notes into practice quizzes and flashcards."
        })]
      }), /*#__PURE__*/_jsxs("div", {
        className: "login panel",
        children: [/*#__PURE__*/_jsx("h1", {
          children: signup ? 'Create your account' : 'Welcome back'
        }), /*#__PURE__*/_jsx("p", {
          children: signup ? 'Start with a new private library. Demo files stay separate.' : 'Sign in to your CiteBodh AI workspace.'
        }), /*#__PURE__*/_jsxs("form", {
          onSubmit: e => {
            e.preventDefault();
            enter(mode);
          },
          children: [signup && /*#__PURE__*/_jsxs("label", {
            children: ["Full name", /*#__PURE__*/_jsx("input", {
              autoComplete: "name",
              required: true,
              maxLength: 64,
              value: name,
              onChange: e => change(e.target.value)
            })]
          }), /*#__PURE__*/_jsxs("label", {
            children: ["Email", /*#__PURE__*/_jsx("input", {
              autoComplete: "email",
              type: "email",
              required: true,
              maxLength: 254,
              value: email,
              onChange: e => setEmail(e.target.value)
            })]
          }), /*#__PURE__*/_jsxs("label", {
            children: ["Password", /*#__PURE__*/_jsx("input", {
              type: "password",
              autoComplete: signup ? 'new-password' : 'current-password',
              minLength: 8,
              maxLength: 200,
              placeholder: "At least 8 characters",
              required: true,
              value: password,
              onChange: e => setPassword(e.target.value)
            })]
          }), error && /*#__PURE__*/_jsx("p", {
            className: "error",
            role: "alert",
            children: error
          }), /*#__PURE__*/_jsxs("button", {
            className: "primary w-full",
            disabled: busy,
            children: [busy && /*#__PURE__*/_jsx(Spin, {}), signup ? 'Create account' : 'Sign in']
          })]
        }), /*#__PURE__*/_jsxs("p", {
          children: [signup ? 'Already registered?' : 'New to CiteBodh AI?', " ", /*#__PURE__*/_jsx("button", {
            className: "link",
            onClick: () => {
              fail('');
              start(signup ? 'login' : 'register');
            },
            children: signup ? 'Sign in' : 'Create account'
          })]
        }), demo && !back && /*#__PURE__*/_jsx("button", {
          className: "outline w-full",
          disabled: busy,
          onClick: () => enter('demo'),
          children: "Explore demo workspace"
        })]
      })]
    })]
  });
}
function Profile() {
  const {
    me,
    refresh,
    notify,
    run,
    logout,
    start
  } = useApp();
  const [name, change] = useState(me.name),
    [language, select] = useState(me.language);
  return /*#__PURE__*/_jsxs(_Fragment, {
    children: [/*#__PURE__*/_jsx(PageHead, {
      title: "Settings",
      sub: "Manage your profile and study preferences."
    }), /*#__PURE__*/_jsxs("div", {
      className: "panel preferences",
      children: [/*#__PURE__*/_jsx("h2", {
        children: "Profile"
      }), /*#__PURE__*/_jsxs("form", {
        onSubmit: e => {
          e.preventDefault();
          run(async () => {
            await api('me', {
              name,
              language
            }, 'PATCH');
            await refresh();
            notify('Profile updated');
          });
        },
        children: [/*#__PURE__*/_jsxs("label", {
          children: ["Name", /*#__PURE__*/_jsx("input", {
            required: true,
            maxLength: 64,
            value: name,
            onChange: e => change(e.target.value)
          })]
        }), /*#__PURE__*/_jsxs("label", {
          children: ["Email", /*#__PURE__*/_jsx("input", {
            disabled: true,
            value: me.email || 'Demo workspace'
          })]
        }), me.ai && /*#__PURE__*/_jsxs("label", {
          children: ["Preferred answer language", /*#__PURE__*/_jsx("select", {
            value: language,
            onChange: e => select(e.target.value),
            children: me.languages.map(l => /*#__PURE__*/_jsx("option", {
              children: l
            }, l))
          })]
        }), /*#__PURE__*/_jsx("button", {
          className: "primary",
          children: "Save changes"
        })]
      }), /*#__PURE__*/_jsx("hr", {}), /*#__PURE__*/_jsx("h2", {
        children: "Study engine"
      }), /*#__PURE__*/_jsx("p", {
        children: me.ai ? 'Ollama is enabled with ' + me.model + '. Answers use indexed passages where available. Each response shows which engine ran.' : 'Local mode ranks passages with BM25 and quotes your sources directly. To enable semantic search, generated answers and translation, start the Ollama configuration described in the setup guide.'
      }), /*#__PURE__*/_jsxs("p", {
        children: ["Scanned PDF support \xB7 ", me.ocr ? 'Tesseract detected' : 'Install Tesseract to enable OCR']
      }), /*#__PURE__*/_jsx("hr", {}), me.demo === 1 ? /*#__PURE__*/_jsxs(_Fragment, {
        children: [/*#__PURE__*/_jsx("h2", {
          children: "Demo workspace"
        }), /*#__PURE__*/_jsx("p", {
          children: "This temporary session includes example documents, activity and scores. Create a private account for your own study history."
        }), /*#__PURE__*/_jsxs("div", {
          className: "flex gap-2 flex-wrap",
          children: [/*#__PURE__*/_jsx("button", {
            className: "primary",
            onClick: () => start('register'),
            children: "Create account"
          }), /*#__PURE__*/_jsx("button", {
            className: "outline",
            onClick: () => start('login'),
            children: "Sign in"
          }), /*#__PURE__*/_jsx("button", {
            className: "outline",
            onClick: logout,
            children: "Leave demo"
          })]
        })]
      }) : /*#__PURE__*/_jsxs("button", {
        className: "outline",
        onClick: logout,
        children: [/*#__PURE__*/_jsx(I, {
          name: "LogOut",
          size: 16
        }), "Sign out"]
      })]
    })]
  });
}
function Sidebar() {
  const {
    me,
    go,
    route,
    start,
    logout,
    openMenu
  } = useApp();
  function nav(id) {
    return /*#__PURE__*/_jsxs("button", {
      className: 'nav ' + (route.page === id ? 'selected' : ''),
      "aria-current": route.page === id ? 'page' : undefined,
      onClick: () => go(id),
      children: [/*#__PURE__*/_jsx(I, {
        name: navIcons[id],
        size: 20
      }), labels[id]]
    }, id);
  }
  return /*#__PURE__*/_jsxs("aside", {
    children: [/*#__PURE__*/_jsxs("div", {
      className: "brandRow",
      children: [/*#__PURE__*/_jsx("button", {
        onClick: () => go('home'),
        children: /*#__PURE__*/_jsx(Brand, {})
      }), /*#__PURE__*/_jsx("span", {
        className: "mobile",
        children: /*#__PURE__*/_jsx(IconBtn, {
          label: "Close menu",
          name: "X",
          onClick: () => openMenu(false)
        })
      })]
    }), /*#__PURE__*/_jsxs("nav", {
      children: [/*#__PURE__*/_jsx("h4", {
        children: "Workspace"
      }), ['home', 'library', 'chat'].map(nav), /*#__PURE__*/_jsx("h4", {
        children: "Study tools"
      }), ['notes', 'quiz', 'flashcards', 'analytics'].map(nav)]
    }), /*#__PURE__*/_jsx("div", {
      className: "spacer"
    }), me.demo === 1 && /*#__PURE__*/_jsxs("div", {
      className: "demoArea",
      children: [/*#__PURE__*/_jsxs("div", {
        className: "flex items-center gap-2",
        children: [/*#__PURE__*/_jsx(I, {
          name: "GraduationCap",
          size: 19
        }), /*#__PURE__*/_jsx("b", {
          children: "Demo workspace"
        })]
      }), /*#__PURE__*/_jsx("p", {
        children: "Exploring sample data? Save your own work with an account."
      }), /*#__PURE__*/_jsx("button", {
        className: "outline w-full",
        onClick: () => start('register'),
        children: "Create account"
      })]
    }), nav('profile'), /*#__PURE__*/_jsxs("div", {
      className: "profile",
      children: [/*#__PURE__*/_jsxs("button", {
        className: "profileMain",
        onClick: () => go('profile'),
        children: [/*#__PURE__*/_jsx("span", {
          className: "avatar",
          children: me.name.split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()
        }), /*#__PURE__*/_jsxs("div", {
          className: "min-w-0",
          children: [/*#__PURE__*/_jsx("strong", {
            className: "truncate",
            children: me.name
          }), /*#__PURE__*/_jsx("small", {
            className: "truncate",
            children: me.demo ? 'Demo student' : me.email
          })]
        })]
      }), me.demo === 1 ? /*#__PURE__*/_jsx("button", {
        className: "link sign",
        onClick: () => start('login'),
        children: "Sign in"
      }) : /*#__PURE__*/_jsx(IconBtn, {
        label: "Sign out",
        name: "LogOut",
        onClick: logout
      })]
    })]
  });
}
function App() {
  const [data, setData] = useState(null),
    [mode, start] = useState(''),
    [error, fail] = useState(''),
    [demo, allow] = useState(true);
  const [route, setRoute] = useState({
      page: 'home',
      key: 0
    }),
    [dialog, modal] = useState(null),
    [toast, notice] = useState(''),
    [menu, openMenu] = useState(false),
    [collapsed, collapse] = useState(false);
  const timer = useRef(),
    version = useRef(0);
  const notify = msg => {
    notice(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => notice(''), 4200);
  };
  const run = async fn => {
    try {
      await fn();
    } catch (e) {
      notify(e.message);
    }
  };
  const go = (page, props = {}) => {
    modal(null);
    openMenu(false);
    setRoute(r => ({
      page,
      ...props,
      key: r.key + 1
    }));
    window.scrollTo(0, 0);
  };
  const refresh = async () => {
    const v = ++version.current;
    const [me, docs, materials, history, stats] = await Promise.all(['me', 'documents', 'materials', 'history', 'analytics?offset=' + -new Date().getTimezoneOffset()].map(p => api(p)));
    if (v === version.current) setData({
      me,
      docs,
      materials,
      history,
      stats
    });
  };
  const enter = async () => {
    localStorage.setItem('visited', 'yes');
    await refresh();
    start('');
    go('home');
  };
  const clear = () => {
    version.current++;
    setData(null);
    modal(null);
    start('login');
    go('home');
  };
  const logout = () => run(async () => {
    await api('logout', {});
    clear();
  });
  useEffect(() => {
    async function init() {
      const health = await api('health');
      allow(health.demo);
      const res = await fetch('/api/me');
      if (res.ok) await enter();else if (health.demo && !localStorage.getItem('visited')) {
        await api('demo', {});
        await enter();
      } else start('login');
    }
    init().catch(e => fail(e.message));
    window.addEventListener('expired', clear);
    return () => window.removeEventListener('expired', clear);
  }, []);
  useEffect(() => {
    const key = e => {
      if (e.key === 'Escape') openMenu(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && data && !mode) {
        e.preventDefault();
        modal({
          type: 'search'
        });
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [data, mode]);
  useEffect(() => {
    if (!data?.me.ai || !data.docs.some(d => !d.indexed)) return;
    const t = setInterval(() => run(refresh), 15000);
    return () => clearInterval(t);
  }, [data]);
  useEffect(() => {
    document.title = (mode ? 'Account' : labels[route.page]) + ' · CiteBodh AI';
  }, [route, mode]);
  if (error) return /*#__PURE__*/_jsxs("div", {
    className: "loading",
    children: [/*#__PURE__*/_jsx(Brand, {}), /*#__PURE__*/_jsx("p", {
      children: error
    }), /*#__PURE__*/_jsx("button", {
      className: "outline",
      onClick: () => location.reload(),
      children: "Retry"
    })]
  });
  if (mode) return /*#__PURE__*/_jsx(Auth, {
    mode: mode,
    start: start,
    demo: demo,
    back: data ? () => start('') : null,
    onSuccess: enter
  });
  if (!data) return /*#__PURE__*/_jsxs("div", {
    className: "loading",
    children: [/*#__PURE__*/_jsx(Brand, {}), /*#__PURE__*/_jsx(Spin, {})]
  });
  const Page = {
    home: Dashboard,
    library: Library,
    chat: Chat,
    profile: Profile,
    analytics: Analytics
  }[route.page] || Study;
  return /*#__PURE__*/_jsx(Context.Provider, {
    value: {
      ...data,
      route,
      go,
      refresh,
      modal,
      notify,
      run,
      start,
      logout,
      openMenu
    },
    children: /*#__PURE__*/_jsxs("div", {
      className: 'app ' + (menu ? 'open ' : '') + (collapsed ? 'collapsed' : ''),
      children: [menu && /*#__PURE__*/_jsx("button", {
        "aria-label": "Dismiss menu",
        className: "scrim",
        onClick: () => openMenu(false)
      }), /*#__PURE__*/_jsx(Sidebar, {}), /*#__PURE__*/_jsxs("main", {
        children: [/*#__PURE__*/_jsxs("header", {
          className: "top",
          children: [/*#__PURE__*/_jsxs("div", {
            className: "flex items-center min-w-0",
            children: [/*#__PURE__*/_jsx(IconBtn, {
              label: "Toggle sidebar",
              name: "PanelLeft",
              size: 20,
              onClick: () => window.innerWidth <= 850 ? openMenu(!menu) : collapse(!collapsed)
            }), /*#__PURE__*/_jsx("span", {
              className: "divider"
            }), /*#__PURE__*/_jsx("b", {
              className: "truncate",
              children: labels[route.page]
            })]
          }), /*#__PURE__*/_jsxs("div", {
            className: "flex gap-3 items-center",
            children: [/*#__PURE__*/_jsxs("button", {
              "aria-label": "Search workspace",
              className: "search",
              onClick: () => modal({
                type: 'search'
              }),
              children: [/*#__PURE__*/_jsx(I, {
                name: "Search",
                size: 17
              }), /*#__PURE__*/_jsx("span", {
                children: "Search workspace..."
              }), /*#__PURE__*/_jsx("kbd", {
                children: "Ctrl K"
              })]
            }), /*#__PURE__*/_jsxs("button", {
              className: "primary",
              onClick: () => modal({
                type: 'upload'
              }),
              children: [/*#__PURE__*/_jsx(I, {
                name: "Upload",
                size: 17
              }), "Upload", /*#__PURE__*/_jsx("span", {
                className: "desktopText",
                children: " documents"
              })]
            })]
          })]
        }), /*#__PURE__*/_jsx("div", {
          className: 'content ' + (route.page === 'chat' ? 'chatContent' : ''),
          children: /*#__PURE__*/_jsx(Page, {}, route.key)
        })]
      }), dialog && /*#__PURE__*/_jsx(Dialogs, {
        config: dialog
      }, dialog.type), toast && /*#__PURE__*/_jsx("div", {
        className: "toast",
        role: "status",
        children: toast
      })]
    })
  });
}
createRoot(document.getElementById('root')).render(/*#__PURE__*/_jsx(App, {}));
