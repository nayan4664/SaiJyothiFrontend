import React, { useEffect, useState } from 'react';
import { Star, MessageSquareQuote } from 'lucide-react';
import { contentApi } from '../lib/content-api';
import { useLanguage } from '../contexts/LanguageContext';
import { ContentShowcasePage } from '../components/ContentShowcasePage';
import type { Testimonial } from '../types/content';

export const Feedback: React.FC = () => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { language } = useLanguage();

  const copy =
    language === 'hi'
      ? {
          title: 'प्रशंसा पत्र',
          subtitle:
            'साई ज्योति प्रकाशन के छात्रों, पुस्तकाध्यक्षों, समन्वयकों और नियमित पाठकों द्वारा साझा की गई टिप्पणियां और सिफारिशें।',
          badge: 'पाठक प्रशंसा',
          loading: 'प्रशंसा पत्र लोड हो रहे हैं...',
          error: 'प्रशंसा पत्र लोड नहीं किए जा सके।',
          empty: 'अभी तक कोई प्रशंसा पत्र उपलब्ध नहीं है।',
        }
      : {
          title: 'Testimonials',
          subtitle:
            'Comments and recommendations shared by students, librarians, coordinators, and regular readers of Sai Jyothi Publication.',
          badge: 'Reader testimonials',
          loading: 'Loading testimonials...',
          error: 'Could not load testimonials.',
          empty: 'No testimonials are available yet.',
        };

  useEffect(() => {
    let isActive = true;

    const loadTestimonials = async () => {
      try {
        const content = await contentApi.getStoreContent();
        if (isActive) {
          setTestimonials(content.testimonials);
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

    void loadTestimonials();

    return () => {
      isActive = false;
    };
  }, [copy.error]);

  return (
    <ContentShowcasePage
      icon={MessageSquareQuote}
      badge={copy.badge}
      title={copy.title}
      subtitle={copy.subtitle}
      theme="dark"
      isLoading={isLoading}
      error={error}
      loadingMessage={copy.loading}
      emptyMessage={!isLoading && !error && testimonials.length === 0 ? copy.empty : undefined}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {testimonials.map((item) => (
          <article
            key={`${item.name}-${item.city}`}
            className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 text-white backdrop-blur"
          >
            <div className="flex items-center gap-1 text-amber-300">
              {Array.from({ length: item.rating }).map((_, index) => (
                <Star key={`${item.name}-${index}`} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <p className="mt-4 text-base leading-relaxed text-white/90">"{item.quote}"</p>
            <div className="mt-6 border-t border-white/10 pt-4">
              <p className="font-semibold text-white">{item.name}</p>
              <p className="text-sm text-slate-300">{item.role}</p>
              <p className="text-sm text-cyan-200">{item.city}</p>
            </div>
          </article>
        ))}
      </div>
    </ContentShowcasePage>
  );
};
