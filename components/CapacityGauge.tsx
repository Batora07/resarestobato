type CapacityGaugeProps = {
  reserved: number;
  capacity: number;
};

export default function CapacityGauge({
  reserved,
  capacity,
}: CapacityGaugeProps) {
  const status =
    capacity === 0
      ? "Fermé"
      : reserved > capacity
        ? "Capacité dépassée"
        : reserved === capacity
          ? "Complet"
          : null;

  return (
    <div className="grid gap-1 text-sm tabular-nums">
      <span>
        Couverts réservés : {reserved} sur {capacity}
        {status && " · " + status}
      </span>
      {capacity > 0 && (
        <meter
          aria-hidden="true"
          className="w-full"
          max={capacity}
          value={Math.min(reserved, capacity)}
        />
      )}
    </div>
  );
}
