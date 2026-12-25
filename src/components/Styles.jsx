export const CSS_ANIMS = `
@keyframes ff-glow { 0%,100%{opacity:0.3} 50%{opacity:0.85} }
@keyframes ff-march { to{stroke-dashoffset:-16} }
@keyframes ff-bob { 0%,100%{transform:translateY(0px)} 50%{transform:translateY(-4px)} }
@keyframes ff-sway { 0%,100%{transform:rotate(-5deg)} 50%{transform:rotate(5deg)} }
@keyframes ff-breathe { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(1.04)} }
@keyframes ff-spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
`;

export function StretchStyleTag() { return <style>{CSS_ANIMS}</style>; }

