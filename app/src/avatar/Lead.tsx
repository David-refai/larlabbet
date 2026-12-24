/* The way in to the design page, and a small hook that gives the pictures of the pupil's own figure when they are ready. */
import {useEffect, useState} from "react";
import {can3D, moves, movesNow, myLook, pics, picsNow, usesMine, type Pics} from "./index";

export function useMine(): Pics | null {
  const look = usesMine() ? myLook() : null, k = JSON.stringify(look), [, upd] = useState(0);
  useEffect(() => { let on = true; if (look && can3D()) { if (!picsNow(look)) pics(look).then(() => on && upd(x => x + 1)).catch(() => {}); if (!movesNow(look) && !matchMedia("(prefers-reduced-motion: reduce)").matches) moves(look).then(() => on && upd(x => x + 1)).catch(() => {}); } return () => { on = false; }; }, [k]); /* the moving pictures come last, on their own */
  return picsNow(look);
}
export function Lead({open}: {open: () => void}) {
  if (!can3D()) return null;
  const l = myLook(), p = picsNow(l);
  return <div className={"avlead" + (l ? "" : " first")}><img src={l ? p ? p.body : "body/fig-start.webp" : "body/fig-group.webp"} alt="" /><div><h2>{l ? "Din egen figur" : "Skapa en egen figur"}</h2><p>{l ? "Byt frisyr, kläder eller färger när du vill." : "Välj ansikte, frisyr och kläder. Sedan är det din figur som går mellan öarna."}</p><button className="avbtn" id="avopen" onClick={open}>{l ? "Ändra figuren" : "Skapa figur"}</button></div></div>;
}
