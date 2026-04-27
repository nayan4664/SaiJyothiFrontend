import React from 'react';

interface BookCoverImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

const isSpreadCover = (src: string) => src.startsWith('/book-covers/');

export const BookCoverImage: React.FC<BookCoverImageProps> = ({ src, alt, className = '', style, ...props }) => {
  const spreadCover = isSpreadCover(src);

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={{
        ...style,
        objectPosition: spreadCover ? 'right center' : style?.objectPosition,
      }}
      {...props}
    />
  );
};
