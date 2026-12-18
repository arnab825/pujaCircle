import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { Address } from '@/types/address.types';

interface ActiveSearchLocationProps {
  isUserRole: boolean;
  isLoadingAddresses: boolean;
  userAddresses: Address[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  tempPincode?: string;
  tempLocation?: string;
  onSetTempLocation: (value: string) => void;
  onClearTempLocation: () => void;
}

export const ActiveSearchLocation: React.FC<ActiveSearchLocationProps> = ({
  isUserRole,
  isLoadingAddresses,
  userAddresses,
  selectedAddressId,
  onSelectAddress,
  tempPincode,
  tempLocation,
  onSetTempLocation,
  onClearTempLocation,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const activeAddress = userAddresses.find((a) => a.id === selectedAddressId) || userAddresses[0] || null;
  const activePin = activeAddress
    ? (activeAddress.pincode || activeAddress.pinCode || '').trim().replace(/\D/g, '')
    : '';
  const hasTempOverride = Boolean(tempPincode || tempLocation);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSetTempLocation(trimmed);
    setIsEditing(false);
  };

  if (hasTempOverride) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-emerald-50/80 border border-emerald-300 rounded-md text-xs">
        <div className="flex items-start gap-2 text-stone-800 min-w-0">
          <MapPin className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                Search location:{' '}
                <strong className="text-stone-950 font-bold">{tempPincode || tempLocation}</strong>
              </span>
              <span className="px-1.5 py-0.5 bg-emerald-200 text-emerald-950 rounded-sm text-[10px] font-bold">
                Temporary override
              </span>
            </div>
            {activePin && (
              <p className="text-[11px] text-stone-600">
                Your saved default address (PIN {activePin}) has not been changed.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
          {isEditing ? (
            <form onSubmit={handleApply} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Area or 6-digit PIN"
                className="w-36 rounded border border-emerald-400 bg-white px-2 py-1 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-2 py-1 rounded border border-stone-300 bg-white text-stone-600 cursor-pointer"
              >
                Cancel
              </button>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraft(tempPincode || tempLocation || '');
                  setIsEditing(true);
                }}
                className="text-emerald-800 hover:underline font-bold cursor-pointer"
              >
                Change
              </button>
              <button
                type="button"
                onClick={onClearTempLocation}
                className="text-red-700 hover:underline font-bold cursor-pointer"
              >
                {activeAddress ? 'Use saved address' : 'Clear location'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (activeAddress) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-amber-50/90 border border-amber-300 rounded-md text-xs">
        <div className="flex items-center gap-2 text-stone-800 min-w-0">
          <MapPin className="h-4 w-4 text-red-700 shrink-0" />
          <span className="truncate">
            Matching Purohits serving your location PIN:{' '}
            <strong className="text-stone-950 font-bold font-mono">{activePin}</strong>
            {activeAddress.city ? ` (${activeAddress.locality || activeAddress.city}, ${activeAddress.state})` : ''}
            {activeAddress.isDefault && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] bg-amber-200 text-stone-800 font-bold uppercase">
                Default
              </span>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {userAddresses.length > 1 && (
            <select
              value={selectedAddressId}
              onChange={(e) => onSelectAddress(e.target.value)}
              className="text-xs h-7 px-2 py-0.5 rounded border border-amber-300 bg-white font-medium text-stone-800 cursor-pointer"
              title="Switch Puja Location"
            >
              {userAddresses.map((addr) => (
                <option key={addr.id} value={addr.id}>
                  {addr.locality || addr.city} ({addr.pincode || addr.pinCode})
                  {addr.isDefault ? ' [Default]' : ''}
                </option>
              ))}
            </select>
          )}
          {isEditing ? (
            <form onSubmit={handleApply} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Area or 6-digit PIN"
                className="w-36 rounded border border-amber-400 bg-white px-2 py-1 text-xs text-stone-800 focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-bold cursor-pointer"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-2 py-1 rounded border border-stone-300 bg-white text-stone-600 cursor-pointer"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                setIsEditing(true);
              }}
              className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
            >
              Search another area
            </button>
          )}
          <Link
            to="/user/addresses"
            className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline underline-offset-2"
          >
            Manage Addresses
          </Link>
        </div>
      </div>
    );
  }

  if (isUserRole && !isLoadingAddresses) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-700">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-stone-500 shrink-0" />
          <span>
            Save your puja venue address to automatically match verified Purohits serving your PIN code.
          </span>
        </div>
        <Link to="/user/addresses" className="font-bold text-red-700 hover:underline shrink-0">
          + Add Puja Location
        </Link>
      </div>
    );
  }

  return null;
};
