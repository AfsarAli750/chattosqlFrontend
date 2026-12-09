import { Database } from "lucide-react";

type ActiveDatabaseCardProps = {
  name: string;
  id: number;
  onChange: () => void;
};

export function ActiveDatabaseCard({ name, id, onChange }: ActiveDatabaseCardProps) {
  return (
    <section className="database-list-card active-database-card" aria-label="Active database">
      <div className="database-list-heading">
        <div><Database size={16} /><b>Active database</b><span>Selected</span></div>
        <button type="button" onClick={onChange}>Change database</button>
      </div>
      <div className="active-database-summary">
        <span className="database-list-icon"><Database size={16} /></span>
        <span className="database-list-name"><b>{name}</b><small>Connection ID {id}</small></span>
      </div>
    </section>
  );
}
