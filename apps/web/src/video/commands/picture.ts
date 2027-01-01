import { isFootage } from "@arture/video";
import {
  CaretsToAxisDashedHorizontal,
  CaretsToAxisDashedVertical,
  Crop,
  Maximize,
  Minimize,
  RotateCwSquare,
  SquareDashedBottom,
} from "lucide-react";
import { chosen } from "../actions";
import { cropInto } from "../choose";
import { flip, footage, putAt, turnOver } from "../clip-actions";
import type { Command, Ctx } from "./types";

const blurred = ({ session }: Pick<Ctx, "session">) => session.tl.store.project.backdrop === "blur";
const any = (c: Ctx) => footage(c).length > 0;

export const PICTURE: Command[] = [
  {
    id: "crop",
    label: "Crop",
    group: "Picture",
    keys: "C",
    icon: Crop,
    when: (c) => chosen(c).length === 1 && isFootage(chosen(c)[0]),
    asks: true,
    run: (c) => cropInto(c.session, chosen(c)[0]!.id),
  },
  {
    id: "fit",
    label: "Fit the frame",
    group: "Picture",
    keys: "F",
    icon: Minimize,
    when: any,
    run: (c) => putAt(c, "fit"),
  },
  {
    id: "fill",
    label: "Fill the frame",
    group: "Picture",
    keys: "Shift F",
    icon: Maximize,
    when: any,
    run: (c) => putAt(c, "fill"),
  },
  {
    id: "flip-x",
    label: "Flip left to right",
    group: "Picture",
    keys: "Shift H",
    icon: CaretsToAxisDashedVertical,
    when: any,
    run: (c) => flip(c, "flipX"),
  },
  {
    id: "flip-y",
    label: "Flip upside down",
    group: "Picture",
    keys: "Shift V",
    icon: CaretsToAxisDashedHorizontal,
    when: any,
    run: (c) => flip(c, "flipY"),
  },
  {
    id: "turn",
    label: "Turn by 90°",
    group: "Picture",
    keys: "R",
    icon: RotateCwSquare,
    when: any,
    run: turnOver,
  },
  {
    id: "backdrop",
    label: "Blurred copy behind it",
    name: (c) => (blurred(c) ? "Plain colour behind it" : "Blurred copy behind it"),
    group: "Picture",
    keys: "Shift B",
    icon: SquareDashedBottom,
    when: any,
    run: ({ session }) =>
      void session.apply("Backdrop", [
        { op: "project", props: { backdrop: blurred({ session }) ? "color" : "blur" } },
      ]),
  },
];
