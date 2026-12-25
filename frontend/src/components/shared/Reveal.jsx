import { useRef } from "react";
import { useEntrance } from "../../lib/useEntrance.js";

// An element whose .rise, .line-in and similar parts (see index.css) animate in when it is
// reached. "id" names the entrance, so it plays once per page load.
export default function Reveal({ as: Tag = "div", id, ...props }) {
  const ref = useRef(null);
  const [motion, play] = useEntrance(ref, id);
  return <Tag ref={ref} data-motion={motion} onFocus={play} {...props} />;
}
