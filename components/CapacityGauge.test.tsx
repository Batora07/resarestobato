import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import CapacityGauge from "./CapacityGauge";

function render(reserved: number, capacity: number) {
  return renderToStaticMarkup(
    <CapacityGauge reserved={reserved} capacity={capacity} />,
  );
}

it("shows the reserved covers and slot capacity", () => {
  const html = render(6, 10);
  expect(html).toContain("Couverts réservés : 6 sur 10");
  expect(html).toContain('max="10"');
  expect(html).toContain('value="6"');
});

it("marks a full slot", () => {
  expect(render(10, 10)).toContain("10 sur 10 · Complet");
});

it("caps only the meter when capacity is reduced", () => {
  const html = render(8, 5);
  expect(html).toContain("8 sur 5 · Capacité dépassée");
  expect(html).toContain('value="5"');
});

it("keeps reservations visible when a slot is closed", () => {
  const html = render(3, 0);
  expect(html).toContain("3 sur 0 · Fermé");
  expect(html).not.toContain("<meter");
});
