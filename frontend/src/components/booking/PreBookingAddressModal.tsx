import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { Address } from '@/types/address.types';
import { addressApi } from '@/api/address.api';
import { geoApi } from '@/api/geo.api';

interface PreBookingAddressModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  savedAddresses: Address[];
  initialPincode?: string;
  initialLocality?: string;
  onAddressRegistered: (newAddress: Address) => void;
}

export const PreBookingAddressModal: React.FC<PreBookingAddressModalProps> = ({
  isOpen,
  onClose,
  userId,
  savedAddresses,
  initialPincode,
  initialLocality,
  onAddressRegistered,
}) => {
  const isReplaceMode = savedAddresses.length >= 2;
  const [pincode, setPincode] = useState(initialPincode || '');
  const [houseNo, setHouseNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [locality, setLocality] = useState(initialLocality || '');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const isDefault = savedAddresses.length === 0;
  const [replaceAddressId, setReplaceAddressId] = useState('');
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setPincode(initialPincode || '');
    setLocality(initialLocality || '');
    setConfirmReplacement(false);
    if (savedAddresses.length >= 2) {
      const nonDefault = savedAddresses.find((a) => !a.isDefault) || savedAddresses[0];
      setReplaceAddressId(nonDefault?.id || '');
    } else {
      setReplaceAddressId('');
    }
  }, [isOpen, initialPincode, initialLocality, savedAddresses]);

  useEffect(() => {
    const clean = pincode.trim();
    if (!/^\d{6}$/.test(clean)) return;
    const controller = new AbortController();
    setIsLookingUp(true);
    geoApi
      .lookupPincode(clean, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted || !res.locations?.length) return;
        const first = res.locations[0];
        if (!locality) setLocality(first.villageTown || first.locality || first.postOffice);
        setCity(first.city || '');
        setDistrict(first.district || '');
        setState(first.state || '');
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setIsLookingUp(false);
      });
    return () => controller.abort();
  }, [pincode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      toast.error('Please enter a valid 6-digit PIN code.');
      return;
    }
    if (!houseNo.trim() || !city.trim() || !district.trim() || !state.trim()) {
      toast.error('Please complete house number, city, district, and state.');
      return;
    }
    if (isReplaceMode && (!replaceAddressId || !confirmReplacement)) {
      toast.error('Please select an address to replace and confirm the replacement.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await addressApi.createAddress(
        {
          houseNo: houseNo.trim(),
          street: street.trim() || undefined,
          landmark: landmark.trim() || undefined,
          locality: locality.trim() || city.trim(),
          villageTown: locality.trim() || undefined,
          city: city.trim(),
          district: district.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          isDefault: savedAddresses.length === 0 ? true : isDefault,
          replaceAddressId: isReplaceMode ? replaceAddressId : undefined,
          confirmReplacement: isReplaceMode ? confirmReplacement : undefined,
        },
        userId
      );

      if (res.success && res.data) {
        toast.success(
          isReplaceMode
            ? 'Address replaced. Past bookings preserve their original venue snapshot.'
            : 'Ceremony address saved.'
        );
        onAddressRegistered(res.data);
      } else {
        toast.error(res.message || 'Failed to save address.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto p-5 bg-white border-2 border-amber-300 rounded-xl">
        <DialogHeader className="text-left">
          <DialogTitle className="text-base font-bold font-serif text-stone-900 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-red-800" />
            <span>
              {isReplaceMode
                ? 'Replace a Saved Address to Continue Booking'
                : 'Register Ceremony Venue Address'}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-stone-600">
            {isReplaceMode
              ? 'You already have the maximum of 2 saved addresses. Select one to replace for this booking.'
              : 'Booking at a new location requires saving the complete venue address first.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {isReplaceMode && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 space-y-2">
              <p className="font-bold text-amber-950">Select saved address to replace:</p>
              <div className="space-y-1.5">
                {savedAddresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex items-start gap-2 p-2 rounded border cursor-pointer ${
                      replaceAddressId === addr.id
                        ? 'border-red-700 bg-white'
                        : 'border-amber-200 bg-amber-50/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="replaceAddressId"
                      checked={replaceAddressId === addr.id}
                      onChange={() => setReplaceAddressId(addr.id)}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="font-semibold text-stone-900">
                        {addr.houseNo}, {addr.locality || addr.city} - {addr.pincode}
                        {addr.isDefault ? ' (Default)' : ''}
                      </p>
                      <p className="text-[11px] text-stone-600">
                        {addr.city}, {addr.district}, {addr.state}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="flex items-start gap-2 text-[11px] text-stone-700 pt-1">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Replacing this address removes it from your profile, while all existing booking history preserves its confirmed venue snapshot.
                </span>
              </div>
              <label className="flex items-center gap-2 font-semibold text-stone-900 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={confirmReplacement}
                  onChange={(e) => setConfirmReplacement(e.target.checked)}
                />
                <span>I confirm replacing the selected address.</span>
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">PIN Code *</Label>
              <Input
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit PIN"
                className="h-9 text-xs"
              />
              {isLookingUp && (
                <span className="text-[10px] text-amber-700">Looking up postal area...</span>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">House / Flat No. *</Label>
              <Input
                value={houseNo}
                onChange={(e) => setHouseNo(e.target.value)}
                placeholder="e.g. Flat 4B, Block CK"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Locality / Area</Label>
              <Input
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Salt Lake"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Landmark (Optional)</Label>
              <Input
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Near Park / Temple"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Street (Optional)</Label>
            <Input
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              placeholder="Street / Sector"
              className="h-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">City *</Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">District *</Label>
              <Input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="District"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">State *</Label>
              <Input
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="State"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 flex gap-2 justify-end">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving || (isReplaceMode && !confirmReplacement)}
              className="text-xs bg-red-800 hover:bg-red-900 text-white font-semibold"
            >
              {isSaving
                ? 'Saving...'
                : isReplaceMode
                  ? 'Replace & Continue Booking'
                  : 'Save & Continue Booking'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
