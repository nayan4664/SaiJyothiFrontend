import React, { useEffect, useState } from 'react';
import { MapPin, Phone, Building2 } from 'lucide-react';
import { contentApi } from '../lib/content-api';
import { useLanguage } from '../contexts/LanguageContext';
import { ContentShowcasePage } from '../components/ContentShowcasePage';
import type { Distributor } from '../types/content';

export const Distributors: React.FC = () => {
  const [distributors, setDistributors] = useState<Distributor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { language } = useLanguage();

  const copy =
    language === 'hi'
      ? {
          title: 'पास के वितरक',
          subtitle:
            'आस-पास के शहरों में विश्वसनीय वितरक बिंदु स्टोर सहायता, संस्थागत ऑर्डरिंग और तेजी से स्थानीय पहुंच के लिए।',
          badge: 'क्षेत्रीय पुस्तक नेटवर्क',
          supportDesk: 'समर्थन डेस्क:',
          loading: 'वितरक लोड हो रहे हैं...',
          error: 'वितरक लोड नहीं किए जा सके।',
          empty: 'अभी कोई वितरक उपलब्ध नहीं है।',
        }
      : {
          title: 'Nearby Distributors',
          subtitle:
            'Trusted distributor points across nearby cities for store assistance, institutional ordering, and quicker local access.',
          badge: 'Regional book network',
          supportDesk: 'Support desk:',
          loading: 'Loading distributors...',
          error: 'Could not load distributors.',
          empty: 'No distributors are available yet.',
        };

  useEffect(() => {
    let isActive = true;

    const loadDistributors = async () => {
      try {
        const content = await contentApi.getStoreContent();
        if (isActive) {
          setDistributors(content.distributors);
          setError(null);
        }
      } catch (loadError) {
        if (isActive) {
          setError(loadError instanceof Error ? loadError.message : copy.error);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadDistributors();

    return () => {
      isActive = false;
    };
  }, [copy.error]);

  return (
    <ContentShowcasePage
      icon={MapPin}
      badge={copy.badge}
      title={copy.title}
      subtitle={copy.subtitle}
      theme="light"
      isLoading={isLoading}
      error={error}
      loadingMessage={copy.loading}
      emptyMessage={!isLoading && !error && distributors.length === 0 ? copy.empty : undefined}
    >
      <div className="grid gap-6 md:grid-cols-2">
        {distributors.map((distributor) => (
          <article
            key={`${distributor.city}-${distributor.partnerName}`}
            className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">
                  {distributor.city}
                </p>
                <h2 className="mt-2 text-2xl font-black text-slate-900">{distributor.partnerName}</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {copy.supportDesk} {distributor.contactPerson}
                </p>
              </div>
              <div className="inline-flex rounded-2xl bg-cyan-100 p-3 text-cyan-700">
                <Building2 className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm text-slate-600">
              <div className="flex items-start rounded-2xl bg-slate-50 p-4">
                <MapPin className="mr-3 mt-0.5 h-4 w-4 flex-shrink-0 text-cyan-700" />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(distributor.mapQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-cyan-700"
                >
                  {distributor.address}
                </a>
              </div>
              <div className="flex items-center rounded-2xl bg-slate-50 p-4">
                <Phone className="mr-3 h-4 w-4 flex-shrink-0 text-cyan-700" />
                <a href={`tel:${distributor.phone.replace(/\s+/g, '')}`} className="transition hover:text-cyan-700">
                  {distributor.phone}
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </ContentShowcasePage>
  );
};
