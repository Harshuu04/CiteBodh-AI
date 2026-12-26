import {React} from "./react.js";
// Lightweight chart for the self-contained distribution.
import { jsx as _jsx, jsxs as _jsxs } from "./react.js";
export default function Chart({
  days,
  max
}) {
  return /*#__PURE__*/_jsxs("div", {
    className: "chart localChart",
    role: "img",
    "aria-label": days.map(d => d.label + ' ' + d.count).join(', '),
    children: [[0, .5, 1].map(v => /*#__PURE__*/_jsx("div", {
      className: "line",
      style: {
        bottom: v * 100 + '%'
      },
      children: /*#__PURE__*/_jsx("span", {
        children: v * max
      })
    }, v)), days.map(d => /*#__PURE__*/_jsxs("div", {
      className: "barCol",
      tabIndex: 0,
      children: [/*#__PURE__*/_jsx("div", {
        className: "bar",
        style: {
          height: d.count / max * 100 + '%'
        }
      }), /*#__PURE__*/_jsx("span", {
        children: d.label
      }), /*#__PURE__*/_jsxs("b", {
        children: [d.count, " activities"]
      })]
    }, d.date))]
  });
}
