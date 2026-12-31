import type { Image, OptionImage } from '@kaduforms/core'
import { Icon } from '../pages/parts.tsx'
import { altOf } from './alt.ts'

export const imageAddress = ({ sha256 }: Pick<OptionImage, 'sha256'>) => `/api/images/${sha256}`

const Drawing = ({ image, alt }: { image: OptionImage; alt: string }) => (
  // With its size there is already room for it before it arrives.
  <img src={imageAddress(image)} alt={alt} width={image.width} height={image.height} loading="lazy" />
)

/** The one of a question, or of a block. */
export const Picture = ({ image, id }: { image: Image; id?: string }) => (
  <div className={`picture picture--${image.wide ? 'wide' : 'small'}`} id={id}>
    <Drawing image={image} alt={altOf(image)} />
  </div>
)

/** The one of an option. If the others have one and it does not, its place. */
export const OptionPicture = ({ image }: { image: OptionImage | undefined }) =>
  image ? (
    <Drawing image={image} alt={image.alt?.trim() ?? ''} />
  ) : (
    <span className="option__blank">
      <Icon name="picture" />
    </span>
  )
