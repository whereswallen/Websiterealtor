import { DomainForm } from "@/components/domains/domain-form";

export default function NewDomainPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Add Domain</h1>
      <DomainForm />
    </div>
  );
}
