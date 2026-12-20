"use client";

import type { ReactNode } from "react";

import type { EnvironmentDTO, PlacementDTO } from "@/lib/api/generated";
import { SMALL_BUTTON } from "@/shared/ui/button-styles";
import { CheckboxField, FieldGroup, NumberField, SelectField, TextField } from "@/shared/ui/fields";

import { ACCESS_LABEL, SERVICE_LABEL, SHAPE_LABEL, STRUCTURE_LABEL } from "./catalog";
import { CONDITION_NAMES, CONDITIONS } from "./conditions";
import {
  belongsInWall,
  editHall,
  editSeat,
  editService,
  editStructure,
  editTable,
  editZone,
  HALL_HEIGHT,
  HALL_SIDE,
  isObject,
  LIMITS,
  moveObject,
  OBJECT_SIZE,
  placeObject,
  rearrange,
  seatGuest,
  seatNames,
  seatsAt,
  setSeatCount,
  setTableOpen,
  type Edit,
  type ObjectRef,
  type Plan,
  type Selection,
} from "./plan";

type ItemSettingsProps = {
  plan: Plan;
  selected: Exclude<Selection, { kind: "guest" }>;
  edit: Edit;
  onSelect: (selection: Selection) => void;
  onCopy: (ref: ObjectRef) => void;
  onRemove: (ref: Selection) => void;
};

/** Every setting of the selected thing. */
export function ItemSettings({ plan, selected, edit, onSelect, onCopy, onRemove }: ItemSettingsProps) {
  return (
    // The key drops half-typed values when something else is selected.
    <div key={`${selected.kind} ${selected.id}`} className="space-y-5">
      <Settings plan={plan} selected={selected} edit={edit} onSelect={onSelect} />
      {selected.kind !== "hall" && (
        <div className="flex gap-2 border-t border-line pt-4">
          {isObject(selected) && (
            <button type="button" className={SMALL_BUTTON} onClick={() => onCopy(selected)}>
              Make a copy
            </button>
          )}
          <button type="button" className={SMALL_BUTTON} onClick={() => onRemove(selected)}>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

type SettingsProps = Pick<ItemSettingsProps, "plan" | "selected" | "edit" | "onSelect">;

function Settings(props: SettingsProps) {
  switch (props.selected.kind) {
    case "hall":
      return <HallSettings {...props} />;
    case "table":
      return <TableSettings {...props} />;
    case "seat":
      return <SeatSettings {...props} />;
    case "structure":
      return <StructureSettings {...props} />;
    case "service":
      return <ServiceSettings {...props} />;
    case "zone":
      return <ZoneSettings {...props} />;
  }
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="text-lg font-semibold wrap-anywhere">{children}</h2>;
}

function HallSettings({ plan, edit }: SettingsProps) {
  const { hall } = plan.layout;
  const set = (patch: Partial<typeof hall>, tag: string) =>
    edit((next) => editHall(next, patch), `hall ${tag}`);
  return (
    <>
      <Title>The hall</Title>
      <TextField label="Name" value={hall.name} maxLength={80} onChange={(name) => set({ name }, "name")} />
      <div className="grid grid-cols-3 gap-2">
        <NumberField label="Width" unit="m" step={0.5} {...HALL_SIDE} value={hall.width} onChange={(width) => set({ width }, "width")} />
        <NumberField label="Depth" unit="m" step={0.5} {...HALL_SIDE} value={hall.depth} onChange={(depth) => set({ depth }, "depth")} />
        <NumberField label="Height" unit="m" step={0.5} {...HALL_HEIGHT} value={hall.height} onChange={(height) => set({ height }, "height")} />
      </div>
      <Conditions
        environment={hall.environment}
        unset="Not set"
        onChange={(environment) => edit((next) => editHall(next, { environment }))}
      />
    </>
  );
}

function TableSettings({ plan, selected, edit, onSelect }: SettingsProps) {
  const { id } = selected;
  const table = plan.layout.tables.find((item) => item.tableId === id);
  const label = plan.snapshot.tables.find((item) => item.tableId === id)?.label;
  if (!table || !label) return null;

  const seats = seatsAt(plan, id);
  const guestAt = guestNames(plan);
  const spare = LIMITS.seat - plan.snapshot.seats.length;
  return (
    <>
      <Title>{label}</Title>
      <TextField
        label="Name"
        value={label}
        maxLength={80}
        onChange={(name) => edit((next) => editTable(next, id, { label: name }), `${id} name`)}
      />
      <div className="grid grid-cols-2 gap-2">
        <SelectField
          label="Shape"
          value={table.shape}
          options={SHAPE_LABEL}
          onChange={(shape) => edit((next) => editTable(next, id, { shape }))}
        />
        <NumberField
          label="Seats"
          min={1}
          max={seats.length + spare}
          value={seats.length}
          onChange={(total) => edit((next) => setSeatCount(next, id, total), `${id} seats`)}
        />
      </div>
      <div>
        <CheckboxField
          label="VIP table"
          checked={table.category === "VIP"}
          onChange={(vip) => edit((next) => editTable(next, id, { category: vip ? "VIP" : "STANDARD" }))}
        />
        <CheckboxField
          label="Open for guests"
          checked={seats.some((seat) => seat.usable)}
          onChange={(open) => edit((next) => setTableOpen(next, id, open))}
        />
      </div>
      <PlacementFields
        selected={selected as ObjectRef}
        placement={table.placement}
        edit={edit}
        shape={table.shape === "ROUND" ? "round" : "box"}
      />
      <Conditions
        environment={table.environment}
        onChange={(environment) => edit((next) => editTable(next, id, { environment }))}
      />
      <FieldGroup title="Chairs">
        <ol className="space-y-0.5">
          {seats.map(({ seatId, accessible, usable }, i) => (
            <li key={seatId}>
              <button
                type="button"
                onClick={() => onSelect({ kind: "seat", id: seatId })}
                className="flex min-h-8 w-full items-baseline justify-between gap-3 rounded-lg px-2 py-1 text-left text-sm hover:bg-ink/6"
              >
                <span>Seat {i + 1}</span>
                <span className="min-w-0 truncate text-xs text-muted">
                  {[
                    guestAt.get(seatId) ?? "Free",
                    accessible && "accessible",
                    !usable && "closed",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={SMALL_BUTTON}
          onClick={() => edit((next) => rearrange(next, id))}
        >
          Space chairs evenly
        </button>
      </FieldGroup>
    </>
  );
}

function SeatSettings({ plan, selected, edit, onSelect }: SettingsProps) {
  const { id } = selected;
  const seat = plan.snapshot.seats.find((item) => item.seatId === id);
  const place = plan.layout.seats.find((item) => item.seatId === id);
  if (!seat || !place) return null;

  const guestId = plan.snapshot.assignments.find((item) => item.seatId === id)?.guestId ?? "";
  const guests = [...plan.snapshot.guests].sort((a, b) =>
    a.alias.localeCompare(b.alias, undefined, { numeric: true }),
  );
  const set = (patch: Parameters<typeof editSeat>[2], tag?: string) =>
    edit((next) => editSeat(next, id, patch), tag && `${id} ${tag}`);
  return (
    <>
      <div>
        <Title>{seatNames(plan.snapshot).get(id)}</Title>
        <button
          type="button"
          className="mt-1 text-sm text-muted underline underline-offset-4 hover:text-ink"
          onClick={() => onSelect({ kind: "table", id: seat.tableId })}
        >
          Go to the whole table
        </button>
      </div>
      <SelectField
        label="Who sits here"
        value={guestId}
        options={[["", "Nobody"], ...guests.map((guest): [string, string] => [guest.guestId, guest.alias])]}
        onChange={(next) =>
          edit((plan) => (next ? seatGuest(plan, next, id) : seatGuest(plan, guestId, null)))
        }
      />
      <div>
        <CheckboxField label="Can be used" checked={seat.usable} onChange={(usable) => set({ usable })} />
        <CheckboxField
          label="Accessible, with wheelchair space"
          checked={seat.accessible}
          onChange={(accessible) => set({ accessible })}
        />
      </div>
      <FieldGroup title="Place at the table">
        <div className="grid grid-cols-3 gap-2">
          <NumberField label="Across" unit="m" step={0.1} min={-100} max={100} value={place.x} onChange={(x) => set({ x }, "x")} />
          <NumberField label="Along" unit="m" step={0.1} min={-100} max={100} value={place.z} onChange={(z) => set({ z }, "z")} />
          <NumberField label="Turn" unit="°" step={5} min={0} max={360} value={place.rotationY} onChange={(rotationY) => set({ rotationY }, "turn")} />
        </div>
      </FieldGroup>
      <Conditions
        environment={place.environment}
        onChange={(environment) => set({ environment })}
      />
    </>
  );
}

function StructureSettings({ plan, selected, edit }: SettingsProps) {
  const { id } = selected;
  const structure = plan.layout.structures.find((item) => item.structureId === id);
  if (!structure) return null;
  return (
    <>
      <Title>{structure.label}</Title>
      <TextField
        label="Name"
        value={structure.label}
        maxLength={80}
        onChange={(label) => edit((next) => editStructure(next, id, (item) => ({ ...item, label })), `${id} name`)}
      />
      <SelectField
        label="Type"
        value={structure.type}
        options={STRUCTURE_LABEL}
        onChange={(type) => edit((next) => editStructure(next, id, (item) => ({ ...item, type })))}
      />
      <PlacementFields
        selected={selected as ObjectRef}
        placement={structure.placement}
        edit={edit}
        shape="tall"
        isInWall={belongsInWall(structure.type)}
      />
    </>
  );
}

function ServiceSettings({ plan, selected, edit }: SettingsProps) {
  const { id } = selected;
  const service = plan.layout.services.find((item) => item.serviceId === id);
  if (!service) return null;
  const set = (patch: Partial<typeof service>, tag?: string) =>
    edit((next) => editService(next, id, (item) => ({ ...item, ...patch })), tag && `${id} ${tag}`);
  return (
    <>
      <Title>{service.label}</Title>
      <TextField label="Name" value={service.label} maxLength={80} onChange={(label) => set({ label }, "name")} />
      <div className="grid grid-cols-2 gap-2">
        <SelectField label="Type" value={service.type} options={SERVICE_LABEL} onChange={(type) => set({ type })} />
        <NumberField
          label="People at once"
          min={1}
          max={10000}
          value={service.capacity}
          onChange={(capacity) => set({ capacity: Math.round(capacity) }, "capacity")}
          onClear={() => set({ capacity: null }, "capacity")}
        />
      </div>
      <SelectField label="Who can use it" value={service.access} options={ACCESS_LABEL} onChange={(access) => set({ access })} />
      <div>
        <CheckboxField label="Open" checked={service.open} onChange={(open) => set({ open })} />
        <CheckboxField label="Accessible" checked={service.accessible} onChange={(accessible) => set({ accessible })} />
      </div>
      <PlacementFields selected={selected as ObjectRef} placement={service.placement} edit={edit} shape="tall" />
    </>
  );
}

function ZoneSettings({ plan, selected, edit }: SettingsProps) {
  const { id } = selected;
  const zone = plan.layout.zones.find((item) => item.zoneId === id);
  if (!zone) return null;
  const set = (patch: Partial<typeof zone>, tag?: string) =>
    edit((next) => editZone(next, id, (item) => ({ ...item, ...patch })), tag && `${id} ${tag}`);
  return (
    <>
      <Title>{zone.label}</Title>
      <TextField label="Name" value={zone.label} maxLength={80} onChange={(label) => set({ label }, "name")} />
      <SelectField label="Who can be here" value={zone.access} options={ACCESS_LABEL} onChange={(access) => set({ access })} />
      <Conditions environment={zone.environment} onChange={(environment) => set({ environment })} />
      <PlacementFields selected={selected as ObjectRef} placement={zone.placement} edit={edit} shape="box" />
    </>
  );
}

type PlacementFieldsProps = {
  selected: ObjectRef;
  placement: PlacementDTO;
  edit: Edit;
  /** "box" leaves out the height, which does not matter for tables and areas. */
  shape: "round" | "box" | "tall";
  isInWall?: boolean;
};

function PlacementFields({ selected, placement, edit, shape, isInWall }: PlacementFieldsProps) {
  const set = (patch: Partial<PlacementDTO>, tag: string) =>
    edit((next) => placeObject(next, selected, patch), `${selected.id} ${tag}`);
  const move = (spot: { x: number; z: number }, tag: string) =>
    edit((next) => (isInWall ? moveObject(next, selected, spot) : placeObject(next, selected, spot)), `${selected.id} ${tag}`);
  const { x, z, width, depth, height, rotationY } = placement;
  return (
    <FieldGroup title="Size and position">
      <div className="grid grid-cols-3 gap-2">
        <NumberField
          label={shape === "round" ? "Across" : "Width"}
          unit="m"
          step={0.1}
          {...OBJECT_SIZE}
          value={width}
          onChange={(value) => set({ width: value }, "width")}
        />
        {shape !== "round" && (
          <NumberField label="Depth" unit="m" step={0.1} {...OBJECT_SIZE} value={depth} onChange={(value) => set({ depth: value }, "depth")} />
        )}
        {shape === "tall" && (
          <NumberField label="Height" unit="m" step={0.1} min={0.01} max={30} value={height} onChange={(value) => set({ height: value }, "height")} />
        )}
        <NumberField label="Turn" unit="°" step={5} min={0} max={360} value={rotationY} onChange={(value) => set({ rotationY: value }, "turn")} />
      </div>
      <p className="text-sm text-muted">Distance from the middle of the hall:</p>
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="Left to right" unit="m" step={0.1} min={-50} max={50} value={x} onChange={(value) => move({ x: value, z }, "x")} />
        <NumberField label="Back to front" unit="m" step={0.1} min={-50} max={50} value={z} onChange={(value) => move({ x, z: value }, "z")} />
      </div>
    </FieldGroup>
  );
}

type ConditionsProps = {
  environment: EnvironmentDTO;
  onChange: (environment: EnvironmentDTO) => void;
  /** What an empty value means. */
  unset?: string;
};

function Conditions({ environment, onChange, unset = "Same as around it" }: ConditionsProps) {
  return (
    <FieldGroup title="Conditions">
      <div className="grid grid-cols-2 gap-2">
        {CONDITION_NAMES.map((name) => (
          <SelectField<string>
            key={name}
            label={CONDITIONS[name].label}
            value={environment[name] ?? ""}
            options={[["", unset], ...Object.entries(CONDITIONS[name].options)]}
            onChange={(value) => onChange({ ...environment, [name]: value || null })}
          />
        ))}
      </div>
    </FieldGroup>
  );
}

function guestNames({ snapshot }: Plan): Map<string, string> {
  const alias = new Map(snapshot.guests.map((guest) => [guest.guestId, guest.alias]));
  return new Map(
    snapshot.assignments.map(({ guestId, seatId }) => [seatId, alias.get(guestId) ?? guestId]),
  );
}
