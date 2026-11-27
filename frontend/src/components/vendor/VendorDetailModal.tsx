import React, { useState } from 'react';
import type { Vendor } from '../../types/vendor';
import {
  X,
  Star,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Mail,
  Phone,
} from 'lucide-react';

interface VendorDetailModalProps {
  vendor: Vendor;
  onClose: () => void;
  onAddToPlan?: (vendor: Vendor) => void;
}

export const VendorDetailModal: React.FC<VendorDetailModalProps> = ({
  vendor,
  onClose,
  onAddToPlan,
}) => {
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [inquirySent, setInquirySent] = useState(false);

  const images =
    vendor.images && vendor.images.length > 0
      ? vendor.images
      : ['https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80'];

  const services = vendor.services || [];

  const handleSendInquiry = () => {
    setInquirySent(true);
    setTimeout(() => {
      if (onAddToPlan) onAddToPlan(vendor);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in">
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="relative w-full max-w-4xl rounded-3xl border overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div
          className="p-5 sm:p-6 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3">
            <span
              style={{
                backgroundColor: 'var(--badge-bg)',
                color: 'var(--badge-text)',
              }}
              className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
            >
              {vendor.category_name || 'Marketplace Partner'}
            </span>
            <div className="flex items-center gap-1 text-xs font-bold text-emerald-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Verified Business</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:opacity-80 transition-opacity cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {/* Main Title & Rating */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h2
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--text-primary)',
                }}
                className="text-2xl sm:text-3xl font-normal tracking-tight"
              >
                {vendor.name}
              </h2>
              <div className="flex items-center gap-2 mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                <MapPin className="w-3.5 h-3.5" />
                <span>{vendor.address}, {vendor.city}</span>
                <span>•</span>
                <span>Service Area: {vendor.service_area}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2 rounded-xl border bg-stone-50 self-start">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="font-bold text-stone-900">{vendor.rating.toFixed(1)}</span>
              <span className="text-xs text-stone-500">({vendor.reviews_count} reviews)</span>
            </div>
          </div>

          {/* Image Showcase */}
          <div className="space-y-2">
            <div className="relative aspect-[16/9] sm:aspect-[21/9] rounded-2xl overflow-hidden bg-stone-100 border">
              <img
                src={images[activeImgIndex] || images[0]}
                alt={vendor.name}
                className="w-full h-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImgIndex(idx)}
                    className={`w-20 h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex-shrink-0 ${
                      activeImgIndex === idx ? 'border-[#87947C] scale-105' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <span style={{ color: 'var(--text-primary)' }} className="text-xs font-bold uppercase tracking-wider block">
              About This Vendor Partner
            </span>
            <p style={{ color: 'var(--text-secondary)' }} className="text-sm leading-relaxed font-light">
              {vendor.description}
            </p>
          </div>

          {/* Itemized Service Packages */}
          {services.length > 0 && (
            <div className="space-y-3">
              <span style={{ color: 'var(--text-primary)' }} className="text-xs font-bold uppercase tracking-wider block">
                Standard & Bespoke Service Packages
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {services.map((svc) => (
                  <div
                    key={svc.id}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                    className="p-4 rounded-2xl border space-y-2 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-sm font-semibold text-stone-900">{svc.name}</h4>
                        <span className="text-sm font-bold text-stone-900 flex-shrink-0">
                          ₹{svc.price.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p style={{ color: 'var(--text-secondary)' }} className="text-xs mt-1 leading-relaxed">
                        {svc.description}
                      </p>
                    </div>

                    <div className="text-[11px] text-stone-500 italic">
                      Pricing Unit: {svc.pricing_unit}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contact Details Card */}
          <div
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
          >
            <div className="space-y-1.5">
              <span className="font-bold uppercase tracking-wider text-stone-800">Direct Partner Dispatch</span>
              <div className="flex flex-wrap items-center gap-4 text-stone-600">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#87947C]" />
                  <span>{vendor.contact_email}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#87947C]" />
                  <span>{vendor.contact_phone}</span>
                </span>
              </div>
            </div>

            {inquirySent ? (
              <span className="text-emerald-700 bg-emerald-100 font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Added to Event Shortlist!</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleSendInquiry}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
                className="px-5 py-2.5 rounded-xl font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition-all cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Add to Event Shortlist</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
