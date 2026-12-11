'use client'

import React from 'react'

interface RevealWordsProps {
  text: string
  className?: string
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div'
  wordClassName?: string
}

export function RevealWords({
  text,
  className = '',
  as: Tag = 'p',
  wordClassName = '',
}: RevealWordsProps) {
  const words = text.split(' ')

  return (
    <Tag className={className} data-reveal-words aria-label={text}>
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          <span className="word-mask" aria-hidden="true">
            <span className={`word-inner ${wordClassName}`}>{word}</span>
          </span>
          {index < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </Tag>
  )
}
