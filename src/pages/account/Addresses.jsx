import { useState } from "react";
import { toast } from "react-toastify";
import { FiEdit2, FiMapPin, FiPlus, FiTrash2 } from "react-icons/fi";
import { Badge, Button, Card, EmptyState, ErrorState, Modal, PageHeader, Skeleton } from "../../components/ui/index.jsx";
import { useAddAddressMutation, useAddressesQuery, useDeleteAddressMutation, useUpdateAddressMutation } from "../../api/shop.js";
import { errMsg } from "../../api/base.js";
import Seo from "../../lib/seo.jsx";
import AddressForm, { AddressLines } from "../checkout/AddressForm.jsx";

const MAX = 20;

export default function Addresses() {
  const { data: addresses = [], isLoading, isError, error, refetch } = useAddressesQuery();
  const [addAddress] = useAddAddressMutation();
  const [updateAddress] = useUpdateAddressMutation();
  const [deleteAddress, { isLoading: deleting }] = useDeleteAddressMutation();
  const [editing, setEditing] = useState(null); // "new" | address
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [defaulting, setDefaulting] = useState(null);

  const save = async (body) => {
    if (editing === "new") {
      await addAddress(body).unwrap();
      toast.success("Address added");
    } else {
      await updateAddress({ id: editing._id, ...body }).unwrap();
      toast.success("Address updated");
    }
    setEditing(null);
  };

  const makeDefault = async (a) => {
    setDefaulting(a._id);
    try {
      await updateAddress({ id: a._id, isDefault: true }).unwrap();
      toast.success("Default address updated");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setDefaulting(null);
    }
  };

  const remove = async () => {
    try {
      await deleteAddress(confirmDelete._id).unwrap();
      toast.success("Address deleted");
      setConfirmDelete(null);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const atLimit = addresses.length >= MAX;

  return (
    <div>
      <Seo title="My addresses" noindex />
      <PageHeader
        title="Addresses"
        description="Save addresses for faster checkout."
        actions={
          addresses.length > 0 && (
            <Button onClick={() => setEditing("new")} disabled={atLimit} title={atLimit ? `You can save up to ${MAX} addresses` : undefined}>
              <FiPlus aria-hidden /> Add address
            </Button>
          )
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <Card key={i} className="space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={FiMapPin}
          title="No saved addresses"
          description="Add an address to speed up checkout."
          action={
            <Button onClick={() => setEditing("new")}>
              <FiPlus aria-hidden /> Add address
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a._id}>
              <Card className={a.isDefault ? "h-full border-green-300 ring-1 ring-green-200" : "h-full"}>
                <div className="mb-2 flex flex-wrap gap-1">
                  <Badge className="capitalize">{a.type || "home"}</Badge>
                  {a.isDefault && <Badge tone="green">Default</Badge>}
                </div>
                <AddressLines address={a} />
                <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                  <Button size="sm" variant="outline" onClick={() => setEditing(a)} aria-label={`Edit address of ${a.fullName}`}>
                    <FiEdit2 aria-hidden /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(a)} className="text-red-600 hover:bg-red-50" aria-label={`Delete address of ${a.fullName}`}>
                    <FiTrash2 aria-hidden /> Delete
                  </Button>
                  {!a.isDefault && (
                    <Button size="sm" variant="ghost" onClick={() => makeDefault(a)} loading={defaulting === a._id} className="ml-auto">
                      Set as default
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === "new" ? "Add a new address" : "Edit address"} size="lg">
        {editing && (
          <AddressForm
            key={editing === "new" ? "new" : editing._id}
            initial={editing === "new" ? (addresses.length === 0 ? { isDefault: true } : undefined) : editing}
            onSubmit={save}
            onCancel={() => setEditing(null)}
            submitLabel={editing === "new" ? "Save address" : "Update address"}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Delete this address?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)} disabled={deleting}>
              Keep it
            </Button>
            <Button variant="danger" onClick={remove} loading={deleting}>
              Delete
            </Button>
          </>
        }
      >
        {confirmDelete && (
          <>
            <AddressLines address={confirmDelete} />
            {confirmDelete.isDefault && addresses.length > 1 && <p className="mt-3 text-xs text-gray-500">Another saved address will become your default.</p>}
          </>
        )}
      </Modal>
    </div>
  );
}
