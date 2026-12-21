/**
 * Every page that targets a search: its title, its words and how its compressor is set up.
 * Measured results come from this site's own compressor, so measure again when the compressor changes.
 */

export interface Preset {
  /** Every file has to end up below this. 1 KB is 1000 bytes here, so the result fits whichever way a website counts. */
  size?: { value: number; unit: 'KB' | 'MB' };
  /** Type of the archive when there are several files. */
  archive?: 'ZIP' | '7Z';
}

export interface ToolPage {
  path: string;
  group: 'Image' | 'Video' | 'PDF' | 'Document' | 'Audio' | 'Archive' | 'Guide';
  h1: string;
  title: string;
  /** Meta description. */
  description: string;
  /** Direct answer under the title. */
  answer: string;
  formats: string[];
  accept?: string;
  /** What to keep when a folder has other files too. */
  filterType?: string;
  preset?: Preset;
  steps: string[];
  sections: { title: string; text?: string[]; list?: string[]; table?: { head: string[]; rows: string[][] } }[];
  faqs: [question: string, answer: string][];
  related: string[];
}

const IMAGES = { group: 'Image', accept: 'image/*', filterType: 'images' } as const;
const VIDEOS = { group: 'Video', accept: 'video/*,.mkv', filterType: 'videos' } as const;
const PDFS = { group: 'PDF', accept: 'application/pdf', filterType: 'PDFs', formats: ['PDF'] } as const;
const SOUNDS = { group: 'Audio', accept: 'audio/*', filterType: 'audio' } as const;

const PRIVATE: [string, string] = ['Are my files uploaded?', 'No. The compressor runs inside your browser, so your files never leave your device.'];
const FREE: [string, string] = ['Is it free?', 'Yes. There is no sign-up and no watermark.'];

const chooseSteps = (what: string) => [
  `Choose ${what}, or drag and drop it onto the page.`,
  'Pick Best quality, Recommended or Smallest size.',
  'Press Compress, then Download.',
];
const sizeSteps = (what: string, size: string) => [
  `Choose ${what}, or drag and drop it onto the page.`,
  `“Under ${size}” is already selected. Press Compress.`,
  'Check the new size and press Download.',
];

/* ---------- Pictures below an exact size ---------- */

interface ImageSize { kb: number; use: string; looks: string; large: string; small: string; tip: string; faq: [string, string]; related: string[] }

const imageSize = ({ kb, use, looks, large, small, tip, faq, related }: ImageSize): ToolPage => ({
  ...IMAGES,
  path: `/compress-image-to-${kb}kb`,
  h1: `Compress Image to ${kb}KB`,
  title: `Compress Image to ${kb}KB Online Free | AIOCompress`,
  description: `Compress a JPG, PNG or WebP image to under ${kb}KB in your browser. Free, no sign-up, and your photo is never uploaded.`,
  answer: `Get a JPG, PNG or WebP photo under ${kb} KB. The size is already set.`,
  formats: ['JPG', 'JPEG', 'PNG', 'WebP', 'AVIF'],
  preset: { size: { value: kb, unit: 'KB' } },
  steps: sizeSteps('your image', `${kb} KB`),
  sections: [
    { title: `What ${kb} KB is enough for`, text: [use, looks] },
    {
      title: 'What to expect',
      text: [`These are two real photos compressed with this page. The tool lowers the quality first, and makes the picture smaller only when quality alone is not enough.`],
      table: { head: ['Original photo', `Result under ${kb} KB`], rows: [['3840 × 2160 JPG, 1.5 MB', large], ['1920 × 1200 JPG, 1.1 MB', small]] },
    },
    { title: 'How to keep it sharp', text: [tip] },
  ],
  faqs: [faq, PRIVATE, [`Will the result be exactly ${kb} KB?`, `It will be at or below ${kb} KB, as close as the format allows. If a file cannot get that small, the page says so.`]],
  related,
});

/* ---------- Videos below an exact size ---------- */

/** Longest 30 fps clip that still gets enough data at each resolution, by the same rule the compressor uses. */
const videoLengths = (mb: number) => {
  const length = (pixels: number) => {
    const video = (pixels * 30 * 0.035) / 1000;
    const audio = Math.min(128, (video / 0.85) * 0.15);
    const seconds = (mb * 8000 * 0.97) / (video + audio);
    return seconds < 100 ? `${Math.round(seconds / 5) * 5} seconds` : `${Math.round(seconds / 60)} minutes`;
  };
  return {
    head: ['Resolution', `Longest clip for ${mb} MB`],
    rows: [['1080p', length(1920 * 1080)], ['720p', length(1280 * 720)], ['480p', length(854 * 480)], ['360p', length(640 * 360)]],
  };
};

interface VideoSize { mb: number; use: string; tip: string; faq: [string, string]; related: string[] }

const videoSize = ({ mb, use, tip, faq, related }: VideoSize): ToolPage => ({
  ...VIDEOS,
  path: `/compress-video-to-${mb}mb`,
  h1: `Compress Video to ${mb}MB`,
  title: `Compress Video to ${mb}MB Online Free | AIOCompress`,
  description: `Make an MP4, MOV or MKV video smaller than ${mb}MB in your browser. Free, no watermark, no sign-up and no upload.`,
  answer: `Get a video under ${mb} MB. The size is already set.`,
  formats: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI'],
  preset: { size: { value: mb, unit: 'MB' } },
  steps: sizeSteps('your video', `${mb} MB`),
  sections: [
    { title: `When you need ${mb} MB`, text: [use] },
    {
      title: `How long can a ${mb} MB video be?`,
      text: ['A file of a fixed size has to share its data across the whole clip, so longer videos get a lower resolution. The tool picks the resolution for you. These are the limits it works with for a 30 fps video:'],
      table: videoLengths(mb),
    },
    { title: 'How to keep it watchable', text: [tip] },
  ],
  faqs: [faq, PRIVATE, ['Is there a watermark?', 'No. The video contains only your own footage.']],
  related,
});

/* ---------- PDFs below an exact size ---------- */

interface PdfSize { size: string; value: number; unit: 'KB' | 'MB'; use: string; result: string[][]; tip: string; faq: [string, string]; related: string[] }

const pdfSize = ({ size, value, unit, use, result, tip, faq, related }: PdfSize): ToolPage => ({
  ...PDFS,
  path: `/compress-pdf-to-${size.toLowerCase()}`,
  h1: `Compress PDF to ${size}`,
  title: `Compress PDF to ${size} Online Free | AIOCompress`,
  description: `Reduce a PDF to under ${size} in your browser. Text stays sharp. Free, no sign-up, and the PDF is never uploaded.`,
  answer: `Get a PDF under ${value} ${unit}. The size is already set.`,
  formats: ['PDF'],
  preset: { size: { value, unit } },
  steps: sizeSteps('your PDF', `${value} ${unit}`),
  sections: [
    { title: `What fits in ${value} ${unit}`, text: [use] },
    {
      title: 'What to expect',
      text: ['Only the pictures inside a PDF lose quality. Text and drawings stay exact. Results from this page:'],
      table: { head: ['Original PDF', `Result under ${value} ${unit}`], rows: result },
    },
    { title: 'If it is still too large', text: [tip] },
  ],
  faqs: [faq, PRIVATE, ['Will the text become blurry?', 'Real text stays sharp. In a scan, every page is a picture, so its text does get softer at small sizes.']],
  related,
});

export const toolPages: ToolPage[] = [
  /* ============================ Images ============================ */
  {
    ...IMAGES,
    path: '/image-compressor',
    h1: 'Image Compressor',
    title: 'Image Compressor: Reduce Image Size Online Free | AIOCompress',
    description: 'Compress JPG, PNG, WebP, AVIF and GIF images online for free, or reduce them to an exact size in KB. Your photos are never uploaded.',
    answer: 'Make JPG, PNG, WebP, AVIF and GIF images smaller, or pick an exact size in KB.',
    formats: ['JPG', 'JPEG', 'PNG', 'WebP', 'AVIF', 'GIF', 'SVG', 'BMP', 'TIFF'],
    steps: chooseSteps('one or more images'),
    sections: [
      {
        title: 'How much smaller will my image get?',
        text: ['Two real photos, compressed with each setting on this page:'],
        table: {
          head: ['Setting', '3840 × 2160 JPG, 1.5 MB', '1920 × 1200 JPG, 1.1 MB'],
          rows: [['Best quality', '689 KB', '501 KB'], ['Recommended', '459 KB', '380 KB'], ['Smallest size', '225 KB', '188 KB']],
        },
      },
      {
        title: 'How to reduce image size in KB',
        text: ['Forms and job portals often ask for a photo below a certain number of KB. Open More options, set Compress by to Exact size, and type the number. These pages have the size filled in already: 20 KB, 50 KB, 100 KB and 200 KB.'],
      },
      {
        title: 'Which format is smallest?',
        text: ['For photos, AVIF and WebP are usually smaller than JPG. For screenshots and logos, PNG or WebP keeps edges clean. You can switch the format under More options when you compress one image.'],
      },
    ],
    faqs: [
      PRIVATE,
      ['Will my photo look worse?', 'With Best quality and Recommended, most people see no difference at normal size. Smallest size can look softer when you zoom in.'],
      ['Can I compress many images at once?', 'Yes, up to 500 files. You get them back in one ZIP.'],
      FREE,
    ],
    related: ['/compress-image-to-50kb', '/compress-image-to-100kb', '/image-compressor/jpg', '/image-compressor/png', '/jpg-vs-webp'],
  },
  {
    ...IMAGES,
    path: '/image-compressor/jpg',
    h1: 'JPG Compressor',
    title: 'JPG Compressor: Compress JPEG Online Free | AIOCompress',
    description: 'Compress JPG and JPEG photos online for free. Cut a photo by more than half with little visible change. Nothing is uploaded.',
    answer: 'Make JPG and JPEG photos much smaller with little visible change.',
    formats: ['JPG', 'JPEG'],
    steps: chooseSteps('one or more JPG photos'),
    sections: [
      {
        title: 'Why JPG photos are so large',
        text: ['Cameras and phones save JPGs at very high quality, because storage is cheap and editing needs the extra detail. On a screen you rarely see that detail, so it can go. In our test, a 1.5 MB photo became 459 KB with the Recommended setting.'],
      },
      {
        title: 'Location and camera details',
        text: ['Photos can contain the place where they were taken, the camera model and the time. This is removed by default. To keep it, open More options and choose Preserve metadata.'],
      },
      {
        title: 'Compress a JPG only once',
        text: ['JPG loses a little detail every time it is saved. Keep the original and always compress from that, not from an already compressed copy.'],
      },
    ],
    faqs: [
      ['Is JPG the same as JPEG?', 'Yes. Old versions of Windows allowed only three letters, so .jpeg became .jpg. The files are identical.'],
      ['How do I get a JPG below a certain size?', 'Open More options, choose Exact size and enter the number of KB.'],
      PRIVATE,
    ],
    related: ['/compress-image-to-100kb', '/compress-image-to-50kb', '/image-compressor/png', '/image-compressor', '/jpg-vs-webp'],
  },
  {
    ...IMAGES,
    path: '/image-compressor/png',
    h1: 'PNG Compressor',
    title: 'PNG Compressor: Compress PNG, Keep Transparency | AIOCompress',
    description: 'Compress PNG images online for free and keep the transparent background. Works for logos, screenshots and graphics, with no upload.',
    answer: 'Make PNG images smaller and keep the transparent background.',
    formats: ['PNG'],
    steps: chooseSteps('one or more PNG images'),
    sections: [
      {
        title: 'How PNG compression works',
        text: [
          'A PNG can store millions of colours, but a logo or screenshot uses only a few. The compressor reduces the picture to 256 colours or fewer and packs it again. A 34 KB chart in our test became 6 KB.',
          'If not a single pixel may change, open More options and choose No quality loss. The file then shrinks less.',
        ],
      },
      {
        title: 'When PNG is the wrong format',
        text: ['Photos saved as PNG are huge, because PNG is made for flat graphics. Switch the format to JPG or WebP under More options, and a photo often shrinks to a fraction of its size.'],
      },
    ],
    faqs: [
      ['Will I lose the transparent background?', 'No. Transparency stays in PNG, WebP and AVIF. Only JPG cannot store it and shows white instead.'],
      ['Why does my gradient show bands?', 'Fewer colours can make soft gradients look striped. Use Best quality or No quality loss for such pictures.'],
      PRIVATE,
    ],
    related: ['/image-compressor/webp', '/image-compressor/jpg', '/image-compressor/svg', '/image-compressor', '/compress-image-to-200kb'],
  },
  {
    ...IMAGES,
    path: '/image-compressor/webp',
    h1: 'WebP Compressor',
    title: 'WebP Compressor: Reduce WebP Size Online | AIOCompress',
    description: 'Compress WebP images online for free, or turn JPG and PNG into WebP for a faster website. Everything stays in your browser.',
    answer: 'Make WebP images smaller, or save JPG and PNG files as WebP.',
    formats: ['WebP', 'JPG', 'PNG'],
    steps: chooseSteps('one or more WebP images'),
    sections: [
      {
        title: 'Why websites use WebP',
        text: ['WebP stores photos and transparent graphics in one format, and is usually smaller than JPG and PNG. All current browsers can show it. Smaller images make pages load faster, which visitors notice and Google measures.'],
      },
      {
        title: 'How to convert an image to WebP',
        list: ['Choose one JPG or PNG image.', 'Open More options and set the format to WebP.', 'Press Compress and download the WebP file.'],
      },
    ],
    faqs: [
      ['Can every browser open WebP?', 'All current versions of Chrome, Safari, Firefox and Edge can. Some older desktop programs cannot, so send JPG if you are unsure.'],
      ['Does it work with animated WebP?', 'Animated WebP files are left unchanged.'],
      PRIVATE,
    ],
    related: ['/jpg-vs-webp', '/webp-vs-avif', '/image-compressor/avif', '/image-compressor/png', '/image-compressor'],
  },
  {
    ...IMAGES,
    path: '/image-compressor/avif',
    h1: 'AVIF Compressor',
    title: 'AVIF Compressor: Compress or Convert to AVIF | AIOCompress',
    description: 'Compress AVIF images online, or save JPG, PNG and WebP images as AVIF for very small files. Free and private.',
    answer: 'Make AVIF images smaller, or save other images as AVIF.',
    formats: ['AVIF', 'JPG', 'PNG', 'WebP'],
    steps: chooseSteps('one or more AVIF images'),
    sections: [
      {
        title: 'What AVIF is good at',
        text: ['AVIF comes from the AV1 video format. It keeps smooth areas such as skies and skin clean at sizes where JPG already shows blocks. In our test, a 1.5 MB photo became 323 KB as AVIF and 459 KB as JPG.'],
      },
      {
        title: 'What to watch out for',
        text: ['Saving AVIF takes longer than JPG or WebP, because it does much more work per picture. Some programs and older devices cannot open it, so it suits websites better than email.'],
      },
    ],
    faqs: [
      ['How do I convert JPG to AVIF?', 'Choose one image, open More options, set the format to AVIF and press Compress.'],
      ['Is AVIF always smaller?', 'No. A photo full of fine texture can come out larger than WebP. Try both and keep the smaller one.'],
      PRIVATE,
    ],
    related: ['/webp-vs-avif', '/image-compressor/webp', '/image-compressor/jpg', '/image-compressor'],
  },
  {
    ...IMAGES,
    path: '/image-compressor/gif',
    h1: 'GIF Compressor',
    title: 'GIF Compressor: Reduce GIF Size Online Free | AIOCompress',
    description: 'Compress animated GIFs online for free. Make a GIF small enough for chat, email or a website without uploading it.',
    answer: 'Make animated GIFs smaller. The animation keeps playing.',
    formats: ['GIF'],
    steps: chooseSteps('one or more GIFs'),
    sections: [
      {
        title: 'How a GIF gets smaller',
        text: ['A GIF stores every frame as a picture with up to 256 colours. The compressor uses fewer colours and packs the frames again. Our 211 KB test GIF became 149 KB with Recommended and 82 KB with Smallest size.'],
      },
      {
        title: 'Getting below a limit',
        text: ['Open More options, choose Exact size and enter the limit. The tool first uses fewer colours, then makes the picture smaller until it fits.'],
      },
      {
        title: 'Still too large?',
        text: ['GIF is an old format and wastes space on long clips. If you still have the video the GIF was made from, compress that instead: an MP4 is usually much smaller and looks better.'],
      },
    ],
    faqs: [
      ['Does the animation still work?', 'Yes. All frames and their speed are kept.'],
      ['Why does my GIF look grainy?', 'With few colours, shades are imitated with patterns of dots. Choose Best quality to keep more colours.'],
      PRIVATE,
    ],
    related: ['/video-compressor/mp4', '/image-compressor/webp', '/image-compressor', '/compress-video-for-discord'],
  },
  {
    ...IMAGES,
    path: '/image-compressor/svg',
    h1: 'SVG Compressor',
    title: 'SVG Compressor: Optimize SVG Files Online | AIOCompress',
    description: 'Make SVG icons, logos and drawings smaller online. Removes hidden editor data and shortens coordinates, all in your browser.',
    answer: 'Make SVG icons, logos and drawings smaller. They stay sharp at any size.',
    formats: ['SVG'],
    steps: chooseSteps('one or more SVG files'),
    sections: [
      {
        title: 'What gets removed',
        list: ['Comments and data that drawing programs add for themselves', 'Empty space between elements, where it is safe', 'Digits in coordinates that are too small to see'],
      },
      {
        title: 'Which setting to use',
        text: ['Best quality keeps the most digits and suits detailed drawings. Smallest size rounds more and suits simple icons. Our 58 KB test drawing became 29 KB and 23 KB.'],
      },
    ],
    faqs: [
      ['Does an SVG lose quality?', 'It stays a vector and sharp at any size. At Smallest size, very fine curves can shift slightly.'],
      ['Can I turn an SVG into a PNG?', 'Yes. Choose one file and set the format to PNG under More options.'],
      PRIVATE,
    ],
    related: ['/image-compressor/png', '/image-compressor/webp', '/image-compressor'],
  },
  imageSize({
    kb: 20,
    use: 'Online forms often ask for a signature or a passport-style photo under 20 KB.',
    looks: 'At this size a photo should be small: about 600 pixels on its longest side looks fine, a full-screen picture does not.',
    large: '18 KB, resized to 1091 × 614', small: '16 KB, resized to 649 × 406',
    tip: 'Crop the photo to the face or the signature before you compress it. Every pixel of background uses part of the 20 KB.',
    faq: ['How do I get a signature below 20 KB?', 'Photograph it on white paper, crop closely around it, and compress it here. A cropped signature normally fits easily.'],
    related: ['/compress-image-to-50kb', '/compress-image-to-100kb', '/image-compressor/jpg', '/compress-pdf-to-100kb'],
  }),
  imageSize({
    kb: 50,
    use: 'A limit of 50 KB is common for ID photos in applications, exam forms and job portals.',
    looks: 'It is enough for a clear portrait of around 800 × 1000 pixels.',
    large: '42 KB, resized to 1742 × 980', small: '44 KB, still 1920 × 1200',
    tip: 'If the form also asks for certain dimensions, such as 600 × 600, resize or crop to those first. A smaller picture gets more quality out of the same 50 KB.',
    faq: ['Which format should I use for a form?', 'JPG, unless the form asks for something else. It is accepted almost everywhere and gets small enough for photos.'],
    related: ['/compress-image-to-20kb', '/compress-image-to-100kb', '/image-compressor/jpg', '/compress-pdf-to-100kb'],
  }),
  imageSize({
    kb: 100,
    use: 'Under 100 KB, a picture loads quickly on a website and passes the limit of many upload forms.',
    looks: 'A photo can stay at full-screen size here, with some loss in fine texture.',
    large: '92 KB, still 3840 × 2160', small: '93 KB, still 1920 × 1200',
    tip: 'For your own website, set the format to WebP under More options. You usually get a better picture in the same 100 KB.',
    faq: ['Can I compress a PNG to 100 KB?', 'Yes. A photo saved as PNG may have to become smaller in pixels, though. Setting the format to JPG keeps it larger and sharper.'],
    related: ['/compress-image-to-50kb', '/compress-image-to-200kb', '/image-compressor/webp', '/image-compressor/png'],
  }),
  imageSize({
    kb: 200,
    use: 'Around 200 KB suits large pictures on websites, online shops and listings.',
    looks: 'Most photos keep their full width and look good on a laptop screen.',
    large: '195 KB, still 3840 × 2160', small: '194 KB, still 1920 × 1200',
    tip: 'Photos with a lot of grass, leaves or grain need the most data. If yours looks rough, make it smaller in pixels rather than accepting lower quality.',
    faq: ['Is 200 KB good enough for printing?', 'For small prints, yes. For posters or photo books, send the original instead.'],
    related: ['/compress-image-to-100kb', '/image-compressor/jpg', '/image-compressor/webp', '/image-compressor'],
  }),

  /* ============================ Video ============================ */
  {
    ...VIDEOS,
    path: '/video-compressor',
    h1: 'Video Compressor',
    title: 'Video Compressor: Reduce Video Size Online Free | AIOCompress',
    description: 'Compress MP4, MOV, MKV, WebM and AVI videos online for free. No watermark, no sign-up, no size limit and no upload.',
    answer: 'Make MP4, MOV, MKV and other videos smaller, with no upload and no watermark.',
    formats: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI', 'M4V', 'WMV', 'FLV', '3GP'],
    steps: chooseSteps('your video'),
    sections: [
      {
        title: 'Why there is no upload',
        text: ['Most online video compressors send your video to a server and back, which takes longest for exactly the videos that need compressing. This one works on your own device. A 2.5 GB, 30-second test video took under two minutes on a desktop computer. Long videos and phones take more time.'],
      },
      {
        title: 'What makes a video smaller',
        list: [
          'Bitrate: how much data each second gets. This matters most.',
          'Resolution: 1080p has a quarter of the pixels of 4K.',
          'Length: half the length is about half the size, so cut what you don’t need first.',
        ],
      },
      {
        title: 'Getting below an exact size',
        text: ['Under More options you can enter a size in MB, and the tool works out bitrate and resolution. There are also ready-made pages for 10, 25, 50 and 100 MB.'],
      },
    ],
    faqs: [
      ['Is there a file size limit?', 'No fixed limit. Your device needs enough free storage for the result.'],
      ['Which browser works best?', 'A current version of Chrome or Edge on a computer is the fastest. In other browsers some formats take longer.'],
      ['Can I keep the subtitles?', 'Yes. Under More options you can keep text subtitles, or add a subtitle file of your own.'],
      PRIVATE,
    ],
    related: ['/compress-video-for-discord', '/compress-video-for-whatsapp', '/compress-video-to-25mb', '/video-compressor/mp4', '/h264-vs-h265'],
  },
  {
    ...VIDEOS,
    path: '/video-compressor/mp4',
    h1: 'MP4 Compressor',
    title: 'MP4 Compressor: Compress MP4 Online Free | AIOCompress',
    description: 'Compress MP4 videos online for free without a watermark. Pick a setting or an exact size in MB. The video never leaves your device.',
    answer: 'Make MP4 videos smaller. No upload, no watermark.',
    formats: ['MP4', 'M4V'],
    steps: chooseSteps('your MP4'),
    sections: [
      {
        title: 'How to make an MP4 smaller without ruining it',
        text: ['Start with Recommended. If the result is still too large, lower the resolution to 720p under More options before you go to a very low quality: a clean 720p picture looks better than a blocky 1080p one.'],
      },
      {
        title: 'The sum behind it',
        text: ['Size = bitrate × length. One minute at 8 Mbps is 60 MB, and at 2 Mbps it is 15 MB. Recordings from phones and games often use 15 to 50 Mbps, which leaves a lot to save.'],
        table: { head: ['Bitrate', 'One minute', 'Ten minutes'], rows: [['1 Mbps', '7.5 MB', '75 MB'], ['2 Mbps', '15 MB', '150 MB'], ['4 Mbps', '30 MB', '300 MB'], ['8 Mbps', '60 MB', '600 MB']] },
      },
    ],
    faqs: [
      ['Will it still play everywhere?', 'Yes. The result is an MP4 with H.264 video and AAC sound, which phones, TVs and browsers can play.'],
      ['Why did my MP4 barely shrink?', 'It was probably compressed before, for example by a chat app. Smallest size or an exact size in MB goes further.'],
      PRIVATE,
    ],
    related: ['/video-compressor', '/compress-video-to-10mb', '/compress-video-to-50mb', '/video-compressor/mov', '/h264-vs-h265'],
  },
  {
    ...VIDEOS,
    path: '/video-compressor/mov',
    h1: 'MOV Compressor',
    title: 'MOV Compressor: Compress iPhone Videos Online | AIOCompress',
    description: 'Compress MOV videos from iPhone and Mac online for free, and save them as MP4 if you like. No upload and no watermark.',
    answer: 'Make MOV videos from iPhone and Mac smaller, or save them as MP4.',
    formats: ['MOV'],
    steps: chooseSteps('your MOV'),
    sections: [
      {
        title: 'Why iPhone videos are so large',
        text: ['iPhones can record in 4K at 60 frames per second, and Macs and editing programs often export in formats made for editing, not sharing. For sending or posting, 1080p is enough. Choose it under More options.'],
      },
      {
        title: 'How to turn MOV into MP4',
        text: ['Choose one video, open More options and set the format to MP4. Windows and Android devices open MP4 more reliably than MOV.'],
      },
    ],
    faqs: [
      ['Does it open iPhone HEVC videos?', 'Yes, if your browser can decode them or our built-in decoder can. The result uses H.264, which plays on more devices.'],
      ['Is MOV better quality than MP4?', 'No. Both are containers, and the quality depends on the video inside them.'],
      PRIVATE,
    ],
    related: ['/video-compressor/mp4', '/compress-video-for-whatsapp', '/video-compressor', '/h264-vs-h265'],
  },
  {
    ...VIDEOS,
    path: '/video-compressor/mkv',
    h1: 'MKV Compressor',
    title: 'MKV Compressor: Reduce MKV Size Online Free | AIOCompress',
    description: 'Compress MKV videos online for free and keep text subtitles, or save them as MP4. Runs in your browser with no upload.',
    answer: 'Make MKV videos smaller, with their text subtitles if you want them.',
    formats: ['MKV'],
    steps: chooseSteps('your MKV'),
    sections: [
      {
        title: 'Subtitles in MKV files',
        text: ['Open More options to decide what happens to the subtitles: leave them out, keep text subtitles in the file, or draw them into the picture so that every player shows them.'],
      },
      {
        title: 'MKV or MP4?',
        text: ['MKV can hold almost anything, but many TVs, phones and websites don’t open it. If you want to share the video, set the format to MP4 under More options.'],
      },
    ],
    faqs: [
      ['Can I compress a full film?', 'Yes, but it takes a while, because every frame is encoded on your own device. Keep the tab open until it is done.'],
      ['Are picture subtitles from discs kept?', 'Only text subtitles can be carried over reliably. Keep the original if you need the others.'],
      PRIVATE,
    ],
    related: ['/video-compressor/mp4', '/video-compressor', '/compress-video-to-100mb', '/h264-vs-h265'],
  },
  {
    ...VIDEOS,
    path: '/compress-video-for-discord',
    h1: 'Discord Video Compressor',
    title: 'Discord Video Compressor: Fit the Upload Limit | AIOCompress',
    description: 'Compress a video for Discord so it uploads without Nitro. Set to 10MB, free, no watermark, and the clip stays on your device.',
    answer: 'Make a clip small enough for Discord without Nitro. Set to 10 MB.',
    formats: ['MP4', 'MOV', 'MKV', 'WebM'],
    preset: { size: { value: 10, unit: 'MB' } },
    steps: sizeSteps('your clip', '10 MB'),
    sections: [
      {
        title: 'What is Discord’s file size limit?',
        text: ['Discord has changed its limits several times, and they can differ between accounts. Free accounts had 10 MB for a long time, and reports from 2026 put the new free limit at 20 MB. This page aims for 10 MB, which fits either way. If yours allows more, open More options and raise the number for a better picture.'],
      },
      {
        title: 'Why “Your files are too powerful” appears',
        text: ['Discord shows this message when a file is over your limit. Screen recordings and game captures often use 20 Mbps or more, so even a 10-second clip can be too large.'],
      },
      {
        title: 'Tips for game clips',
        list: ['Cut the clip to the moment that matters. Length costs more than anything else.', 'Up to about 30 seconds can stay at 1080p within 10 MB. Longer clips get a lower resolution automatically.', 'Use MP4, so that it plays inside the chat.'],
      },
    ],
    faqs: [
      ['Will the video play inside Discord?', 'Yes, if it is an MP4 or WebM. For a MOV or MKV, set the format to MP4 under More options.'],
      ['Can I compress a GIF for Discord too?', 'Yes, with the GIF compressor. A short MP4 usually looks better at the same size.'],
      PRIVATE,
    ],
    related: ['/compress-video-to-10mb', '/compress-video-to-50mb', '/image-compressor/gif', '/video-compressor/mp4'],
  },
  {
    ...VIDEOS,
    path: '/compress-video-for-whatsapp',
    h1: 'WhatsApp Video Compressor',
    title: 'WhatsApp Video Compressor: Send Long Videos | AIOCompress',
    description: 'Compress a video for WhatsApp so it sends without being cut. Free, no watermark, and your video is never uploaded to us.',
    answer: 'Make a video small enough to send on WhatsApp. Set to 64 MB.',
    formats: ['MP4', 'MOV', 'MKV', 'AVI'],
    preset: { size: { value: 64, unit: 'MB' } },
    steps: sizeSteps('your video', '64 MB'),
    sections: [
      {
        title: 'How large can a WhatsApp video be?',
        text: ['Guides from 2026 report about 100 MB for a video sent in the chat on a fast connection, and about 64 MB on a slow one. Older guides still say 16 MB. Files sent as a document can be up to 2 GB. This page aims for 64 MB, which leaves room on every connection.'],
      },
      {
        title: 'How to send it in better quality',
        text: ['WhatsApp compresses videos from your gallery again. To avoid that, attach the compressed video as a document. The other person then gets exactly the file you made.'],
      },
      {
        title: 'How long can the video be?',
        table: videoLengths(64),
      },
    ],
    faqs: [
      ['Why does WhatsApp say the video is too long?', 'The video is over the limit for chat videos, so WhatsApp offers to cut it. Compress it here first, or send it as a document.'],
      ['Which format does WhatsApp need?', 'MP4 is the safest choice. For other formats, set MP4 under More options.'],
      PRIVATE,
    ],
    related: ['/compress-video-to-100mb', '/compress-video-to-25mb', '/video-compressor/mov', '/video-compressor/mp4'],
  },
  videoSize({
    mb: 10,
    use: 'Forums, support forms and older chat apps often stop at 10 MB. GitHub also takes videos up to 10 MB in repositories on its free plan.',
    tip: 'Keep it short. Under half a minute can stay in Full HD. For a longer talk or screen recording, 480p is still readable if the text on screen is large.',
    faq: ['Can a 10-minute video be 10 MB?', 'Technically yes, but it will be tiny and blurry. Cut it into parts or share a link instead.'],
    related: ['/compress-video-for-discord', '/compress-video-to-25mb', '/video-compressor/mp4'],
  }),
  videoSize({
    mb: 25,
    use: 'Gmail lets personal accounts attach up to 25 MB per email in total. Anything larger is replaced by a Google Drive link. If the email has other attachments too, or goes to a company address with a lower limit, choose 10 or 20 MB instead.',
    tip: 'One minute of video fits in Full HD. If you are sending several clips in one email, they share the 25 MB, so enter a smaller number under More options.',
    faq: ['How do I email a video that is too large?', 'Compress it to 25 MB here and attach it. If it is longer than a few minutes, a link to a cloud drive gives a better picture.'],
    related: ['/compress-video-to-10mb', '/compress-video-to-50mb', '/compress-video-for-whatsapp', '/compress-pdf-to-1mb'],
  }),
  videoSize({
    mb: 50,
    use: 'A video of 50 MB suits learning platforms, application portals and Discord’s Nitro Basic plan, which allows 50 MB.',
    tip: 'A few minutes fit in good quality. For a presentation with mostly still slides, a lower frame rate costs nothing you would notice, so record at 30 fps rather than 60.',
    faq: ['How many minutes is 50 MB?', 'Almost three minutes in 1080p or about six minutes in 720p, at 30 frames per second.'],
    related: ['/compress-video-to-25mb', '/compress-video-to-100mb', '/compress-video-for-discord'],
  }),
  videoSize({
    mb: 100,
    use: 'At 100 MB a video keeps good quality for several minutes. GitHub accepts videos up to 100 MB in repositories on a paid plan, and many course and event websites use the same limit.',
    tip: 'Leave the resolution at 1080p unless the video is longer than about five minutes. 4K brings no benefit at this size.',
    faq: ['Can I compress a 1 GB video to 100 MB?', 'Yes. Whether it still looks good depends on its length, not on how large it was before.'],
    related: ['/compress-video-to-50mb', '/compress-video-for-whatsapp', '/video-compressor', '/video-compressor/mkv'],
  }),

  /* ============================ PDF ============================ */
  {
    ...PDFS,
    formats: ['PDF'],
    path: '/pdf-compressor',
    h1: 'PDF Compressor',
    title: 'Compress PDF Online Free: Reduce PDF Size | AIOCompress',
    description: 'Compress PDF files online for free. Text stays sharp, and your PDF is never uploaded. Or reduce it to 100KB, 200KB, 500KB or 1MB.',
    answer: 'Make PDFs smaller while the text stays sharp. Your PDF is never uploaded.',
    steps: chooseSteps('one or more PDFs'),
    sections: [
      {
        title: 'How much smaller will my PDF get?',
        text: ['It depends on what is inside. Pictures shrink a lot and text hardly at all, because text is kept exactly.'],
        table: {
          head: ['Setting', 'PDF with photos, 6.1 MB', 'Scanned page, 633 KB'],
          rows: [['Best quality', '571 KB', 'No change'], ['Recommended', '379 KB', '388 KB'], ['Smallest size', '54 KB', '153 KB']],
        },
      },
      {
        title: 'Why this matters for private documents',
        text: ['Contracts, payslips and ID scans are the PDFs people compress most. Here they are opened and compressed by your own browser, so no copy ends up on a server.'],
      },
      {
        title: 'What cannot be compressed',
        list: ['PDFs with a password are left as they are. Remove the password first.', 'Digitally signed PDFs are left as they are, because any change would break the signature.', 'PDFs with only text are small already.'],
      },
    ],
    faqs: [
      ['Is it safe to compress a PDF online?', 'On this site, yes: the PDF is not sent anywhere. You can check it yourself by switching off your internet connection after the page has been used once, then compressing again.'],
      ['Will the text become blurry?', 'Text made on a computer stays sharp. Scanned text is a picture, so use Best quality or Recommended for scans.'],
      ['How do I reduce a PDF to a certain size?', 'Open More options, choose Exact size and enter the number of KB or MB.'],
      FREE,
    ],
    related: ['/compress-pdf-to-100kb', '/compress-pdf-to-200kb', '/compress-pdf-to-1mb', '/word-compressor', '/document-compressor'],
  },
  pdfSize({
    size: '100KB', value: 100, unit: 'KB',
    use: 'Government and exam portals often want certificates and ID scans under 100 KB. One or two scanned pages fit, or many pages of plain text.',
    result: [['PDF with photos, 6.1 MB', '39 KB'], ['Scanned page, 633 KB', '95 KB']],
    tip: 'Upload only the pages they ask for. Scan in black and white or grey at 150 dpi, because a colour scan at 600 dpi has sixteen times as many dots.',
    faq: ['Why can’t my PDF reach 100 KB?', 'It probably has many pages, or embedded fonts that take up the space. Fewer pages help most.'],
    related: ['/compress-pdf-to-200kb', '/compress-image-to-50kb', '/pdf-compressor', '/compress-image-to-100kb'],
  }),
  pdfSize({
    size: '200KB', value: 200, unit: 'KB',
    use: 'A few scanned pages, such as a certificate with its back side, or a CV with a photo.',
    result: [['PDF with photos, 6.1 MB', '115 KB'], ['Scanned page, 633 KB', '95 KB']],
    tip: 'Save a CV directly from Word as a PDF instead of printing and scanning it. The text then stays text, and the file is tiny.',
    faq: ['Will a scanned page still be readable?', 'One to three pages normally are. Open the result and read the smallest text before you send it.'],
    related: ['/compress-pdf-to-100kb', '/compress-pdf-to-500kb', '/pdf-compressor', '/word-compressor'],
  }),
  pdfSize({
    size: '500KB', value: 500, unit: 'KB',
    use: 'Reports with a handful of pictures, short scanned contracts and application files with several certificates.',
    result: [['PDF with photos, 6.1 MB', '304 KB'], ['Scanned page, 633 KB', '470 KB']],
    tip: 'If one page has a large photo, replace it with a smaller version in the original document. A single picture can use more space than fifty pages of text.',
    faq: ['Can I compress several PDFs to 500 KB each?', 'Yes. Choose them together. The limit applies to every PDF, and you get them back in one ZIP.'],
    related: ['/compress-pdf-to-200kb', '/compress-pdf-to-1mb', '/pdf-compressor', '/document-compressor'],
  }),
  pdfSize({
    size: '1MB', value: 1, unit: 'MB',
    use: 'Brochures, presentations saved as PDF and longer scans. Most files look almost unchanged at this size.',
    result: [['PDF with photos, 6.1 MB', '665 KB']],
    tip: 'For a long scan, divide the limit by the number of pages. Below about 50 KB per page, scanned text starts to look rough.',
    faq: ['How can I reduce a PDF below 1 MB without losing quality?', 'Try Best quality first. If that is already under 1 MB, you keep more detail than with a fixed limit.'],
    related: ['/compress-pdf-to-500kb', '/pdf-compressor', '/powerpoint-compressor', '/compress-video-to-25mb'],
  }),

  /* ============================ Documents ============================ */
  {
    group: 'Document',
    accept: '.docx,.xlsx,.pptx,.odt,.ods,.odp,.pdf,.doc,.xls,.ppt,.txt,.csv',
    filterType: 'documents',
    path: '/document-compressor',
    h1: 'Document Compressor',
    title: 'Document Compressor: Word, Excel, PowerPoint | AIOCompress',
    description: 'Reduce the size of Word, Excel, PowerPoint and PDF files online for free. The layout stays the same and nothing is uploaded.',
    answer: 'Make Word, Excel, PowerPoint and PDF files smaller. The layout stays the same.',
    formats: ['DOCX', 'XLSX', 'PPTX', 'PDF', 'ODT', 'TXT', 'CSV'],
    steps: chooseSteps('one or more documents'),
    sections: [
      {
        title: 'Where the size comes from',
        text: ['Office files are containers with text and pictures. A photo pasted from a phone keeps its full size, even when you scale it down on the page. The compressor makes those pictures smaller and leaves text, tables and layout alone.'],
      },
      {
        title: 'What to expect from each type',
        table: {
          head: ['Type', 'What happens'],
          rows: [
            ['Word, PowerPoint', 'Large savings when there are pictures'],
            ['Excel', 'Little change, because sheets hold mostly numbers'],
            ['PDF', 'Large savings for photos and scans'],
            ['TXT, CSV, old DOC and XLS', 'Packed into a ZIP when that is much smaller'],
          ],
        },
      },
    ],
    faqs: [
      ['Can I still edit the document?', 'Yes. You get the same type of file back, ready to open in Word, Excel or PowerPoint.'],
      ['Why is the size the same with every setting?', 'A document with only text has nothing that can lose quality, so all settings give nearly the same size.'],
      PRIVATE,
    ],
    related: ['/word-compressor', '/powerpoint-compressor', '/pdf-compressor', '/zip-compressor'],
  },
  {
    group: 'Document',
    accept: '.docx,.doc,.odt',
    filterType: 'documents',
    path: '/word-compressor',
    h1: 'Word Document Compressor',
    title: 'Compress Word Document: Reduce DOCX Size Free | AIOCompress',
    description: 'Compress a Word document online for free. Shrinks the pictures in a DOCX and keeps text and layout. Nothing is uploaded.',
    answer: 'Make a Word document smaller by shrinking its pictures. Text and layout stay the same.',
    formats: ['DOCX', 'DOC', 'ODT'],
    steps: chooseSteps('your Word document'),
    sections: [
      {
        title: 'What happens to the document',
        text: ['Pictures are saved more efficiently, and hidden data that Word adds while you edit is removed. A 1.0 MB document with photos became 186 KB with Recommended in our test.'],
      },
      {
        title: 'How to keep Word files small',
        list: [
          'Insert pictures from a file instead of pasting them from another program.',
          'In Word for Windows, use Picture Format, Compress Pictures to delete cropped parts.',
          'Embed fonts only if the reader really needs them.',
        ],
      },
      {
        title: 'Old .doc files',
        text: ['DOC is the format from before 2007 and cannot be compressed from the inside. Save it as DOCX in Word first. Otherwise you get it back in a ZIP.'],
      },
    ],
    faqs: [
      ['Will the formatting change?', 'No. Fonts, tables, headings and page breaks are left alone.'],
      ['Should I send Word or PDF?', 'PDF, if nobody has to edit it. It looks the same on every device.'],
      PRIVATE,
    ],
    related: ['/pdf-compressor', '/powerpoint-compressor', '/document-compressor', '/compress-pdf-to-200kb'],
  },
  {
    group: 'Document',
    accept: '.pptx,.ppt,.odp',
    filterType: 'documents',
    path: '/powerpoint-compressor',
    h1: 'PowerPoint Compressor',
    title: 'PowerPoint Compressor: Reduce PPTX Size Free | AIOCompress',
    description: 'Compress a PowerPoint presentation online for free. Makes the pictures in a PPTX smaller so you can email it. No upload.',
    answer: 'Make a presentation small enough to email. Slides and animations stay the same.',
    formats: ['PPTX', 'PPT', 'ODP'],
    steps: chooseSteps('your presentation'),
    sections: [
      {
        title: 'Why presentations get so large',
        text: ['Every full-slide photo is stored at its original size, often 5 MB or more each. A projector or laptop shows far fewer pixels than that, so the pictures can shrink a lot before anyone in the room notices.'],
      },
      {
        title: 'Slides with videos',
        text: ['Videos inside a presentation are not changed. Compress the video first with the video compressor, then insert the smaller file into your slides.'],
      },
    ],
    faqs: [
      ['Do animations and notes stay?', 'Yes. Only the pictures and unneeded data change.'],
      ['Can I email it afterwards?', 'Gmail allows 25 MB of attachments per email, and most picture-based presentations fit in that once compressed.'],
      PRIVATE,
    ],
    related: ['/word-compressor', '/compress-pdf-to-1mb', '/video-compressor', '/document-compressor'],
  },

  /* ============================ Audio ============================ */
  {
    ...SOUNDS,
    path: '/audio-compressor',
    h1: 'Audio Compressor',
    title: 'Audio Compressor: Reduce Audio File Size Online | AIOCompress',
    description: 'Compress MP3, WAV, M4A, FLAC, AAC and OGG files online for free. Make recordings and music smaller without uploading them.',
    answer: 'Make MP3, WAV, M4A, FLAC and other audio files smaller.',
    formats: ['MP3', 'WAV', 'M4A', 'AAC', 'FLAC', 'OGG', 'Opus', 'WMA', 'AIFF'],
    steps: chooseSteps('one or more audio files'),
    sections: [
      {
        title: 'File size, not loudness',
        text: ['“Audio compression” has two meanings. This tool makes the file smaller. It does not even out loud and quiet parts, which is what a compressor does in music production.'],
      },
      {
        title: 'Which setting for what',
        table: {
          head: ['Recording', 'Setting'],
          rows: [['Music', 'Best quality'], ['Podcasts and interviews', 'Recommended'], ['Voice notes and lectures', 'Smallest size']],
        },
      },
    ],
    faqs: [
      ['Does the format change?', 'No. An MP3 stays an MP3 and a WAV stays a WAV.'],
      ['Why did my FLAC hardly shrink?', 'FLAC is already packed without any loss, so there is little left to save.'],
      PRIVATE,
    ],
    related: ['/mp3-compressor', '/wav-compressor', '/video-compressor', '/lossy-vs-lossless-compression'],
  },
  {
    ...SOUNDS,
    path: '/mp3-compressor',
    h1: 'MP3 Compressor',
    title: 'MP3 Compressor: Reduce MP3 File Size Online | AIOCompress',
    description: 'Compress MP3 files online for free by lowering the bitrate. Good for podcasts, lectures and voice recordings. No upload.',
    answer: 'Make MP3 files smaller by lowering their bitrate.',
    formats: ['MP3'],
    steps: chooseSteps('one or more MP3s'),
    sections: [
      {
        title: 'Bitrate decides the size',
        text: ['The size of an MP3 depends only on its bitrate and its length, not on what you hear. Going from 320 to 160 kbps halves the file.'],
        table: {
          head: ['Bitrate', 'One hour', 'Good for'],
          rows: [['320 kbps', '144 MB', 'Music archive'], ['192 kbps', '86 MB', 'Music'], ['128 kbps', '58 MB', 'Podcasts with music'], ['64 kbps', '29 MB', 'Speech']],
        },
      },
      {
        title: 'Real result',
        text: ['Our 315 KB test MP3 became 158 KB with Best quality, 126 KB with Recommended and 63 KB with Smallest size.'],
      },
    ],
    faqs: [
      ['Can I make a low-quality MP3 sound better?', 'No. Detail that was removed earlier cannot be brought back, so keep your originals.'],
      ['Can I choose an exact size?', 'Yes. Open More options, choose Exact size and enter the number of KB or MB.'],
      PRIVATE,
    ],
    related: ['/audio-compressor', '/wav-compressor', '/lossy-vs-lossless-compression'],
  },
  {
    ...SOUNDS,
    path: '/wav-compressor',
    h1: 'WAV Compressor',
    title: 'WAV Compressor: Make WAV Files Smaller Online | AIOCompress',
    description: 'Compress WAV files online for free and keep them as WAV. Makes large recordings smaller in your browser, with no upload.',
    answer: 'Make WAV recordings smaller and keep them as WAV.',
    formats: ['WAV'],
    steps: chooseSteps('one or more WAV files'),
    sections: [
      {
        title: 'Why WAV files are huge',
        text: ['WAV stores the sound without any compression. One minute in CD quality takes about 10 MB. The only ways to shrink a WAV are fewer measurements per second, less depth, or mono instead of stereo.'],
      },
      {
        title: 'What each setting does',
        table: {
          head: ['Setting', 'Sound', '1.5 MB test file'],
          rows: [['Best quality', '44.1 kHz, 16-bit', '1.3 MB'], ['Recommended', '32 kHz, 16-bit', '1.0 MB'], ['Smallest size', '22 kHz, 16-bit, mono', '345 KB']],
        },
      },
      {
        title: 'When to use something else',
        text: ['If the sound may not change at all, use a ZIP or convert to FLAC in an audio program. For sharing music, MP3 is far smaller at the same audible quality.'],
      },
    ],
    faqs: [
      ['Who needs WAV anyway?', 'Editors, phone systems and some devices accept only WAV. For those, a smaller WAV is better than another format.'],
      ['Is Smallest size good enough for speech?', 'Yes. Speech stays clear at 22 kHz in mono. Music loses its brightness.'],
      PRIVATE,
    ],
    related: ['/mp3-compressor', '/audio-compressor', '/zip-compressor'],
  },

  /* ============================ Archives ============================ */
  {
    group: 'Archive',
    path: '/archive-compressor',
    h1: 'Archive Compressor',
    title: 'Archive Compressor: Make ZIP, 7Z and TAR Files | AIOCompress',
    description: 'Pack files into a ZIP, 7Z, TAR or TAR.GZ online for free, or make an existing ZIP smaller. Everything happens in your browser.',
    answer: 'Pack files into a ZIP, 7Z or TAR, or make an existing ZIP smaller.',
    formats: ['ZIP', '7Z', 'TAR', 'TAR.GZ'],
    steps: ['Choose your files, or an existing ZIP.', 'Under More options, pick ZIP, 7Z, TAR or TAR.GZ.', 'Press Compress, then Download.'],
    sections: [
      {
        title: 'Which archive type should I use?',
        table: {
          head: ['Type', 'Best for'],
          rows: [['ZIP', 'Sending to anyone. Every computer opens it.'], ['7Z', 'The smallest archive, for your own backups'], ['TAR.GZ', 'Linux servers and source code'], ['TAR', 'Bundling only, without compression']],
        },
      },
      {
        title: 'Your files are made smaller too',
        text: ['Pictures, videos and PDFs hardly shrink inside an archive. This tool compresses each of them first with its own method, and packs them afterwards. If nothing inside may change, use a program such as 7-Zip instead.'],
      },
    ],
    faqs: [
      ['Does a ZIP make videos smaller?', 'No. Videos are compressed already. Use the video compressor to make them smaller.'],
      ['How many files can I add?', 'Up to 500 at a time, including whole folders.'],
      PRIVATE,
    ],
    related: ['/zip-compressor', '/7z-compressor', '/folder-compressor', '/zip-vs-7z'],
  },
  {
    group: 'Archive',
    path: '/zip-compressor',
    preset: { archive: 'ZIP' },
    h1: 'ZIP Compressor',
    title: 'ZIP Compressor: Create or Shrink ZIP Files Online | AIOCompress',
    description: 'Create a ZIP from your files online for free, or make an existing ZIP file smaller. No software and no upload.',
    answer: 'Make a ZIP from your files, or make a ZIP you already have smaller.',
    formats: ['Any files', 'ZIP'],
    steps: ['Choose two or more files for a new ZIP, or one ZIP to make it smaller.', 'Pick Best quality, Recommended or Smallest size.', 'Press Compress, then Download.'],
    sections: [
      {
        title: 'How to make a ZIP file smaller',
        text: ['Zipping a ZIP again does nothing. What helps is to pack it with a stronger setting and to compress the pictures inside. With Smallest size, this tool does both.'],
      },
      {
        title: 'How to open a ZIP',
        list: ['Windows: right-click the file and choose Extract All.', 'Mac: double-click it.', 'iPhone and Android: tap it in the Files app.'],
      },
    ],
    faqs: [
      ['Can I compress a ZIP with a password?', 'No. Its contents cannot be read without the password, so it is left unchanged.'],
      ['Why is my ZIP as large as the files?', 'JPG, MP4 and similar files are already packed. A ZIP only bundles them.'],
      PRIVATE,
    ],
    related: ['/zip-vs-7z', '/7z-compressor', '/folder-compressor', '/archive-compressor'],
  },
  {
    group: 'Archive',
    path: '/7z-compressor',
    preset: { archive: '7Z' },
    h1: '7Z Compressor',
    title: '7Z Compressor: Create 7Z Archives Online Free | AIOCompress',
    description: 'Create 7Z archives online for free, without installing 7-Zip. Often smaller than ZIP for text, code and data. No upload.',
    answer: 'Make 7Z archives without installing a program. Often smaller than ZIP.',
    formats: ['Any files'],
    steps: ['Choose two or more files, or a folder.', '7Z is already selected. Press Compress.', 'Press Download.'],
    sections: [
      {
        title: 'How much smaller is 7Z?',
        text: ['7Z looks for repetition across all files together, while ZIP packs each file on its own. A 716 KB set with a CSV, a Word and an Excel file became 349 KB as ZIP and 291 KB as 7Z in our test.'],
      },
      {
        title: 'When 7Z pays off',
        list: ['Many similar files, such as logs, source code or exports', 'Large text and data files', 'Backups that you open yourself'],
      },
    ],
    faqs: [
      ['How do I open a 7Z file?', 'With 7-Zip or WinRAR on Windows, or The Unarchiver on a Mac. Current versions of Windows 11 can open it directly.'],
      ['Why does 7Z take longer?', 'It searches for repeated data much more thoroughly than ZIP, which needs more time and memory.'],
      PRIVATE,
    ],
    related: ['/zip-vs-7z', '/zip-compressor', '/archive-compressor', '/folder-compressor'],
  },
  {
    group: 'Archive',
    path: '/folder-compressor',
    h1: 'Folder Compressor',
    title: 'Folder Compressor: Compress a Folder Online Free | AIOCompress',
    description: 'Compress a whole folder online for free and get one ZIP or 7Z back. Subfolders are kept and nothing is uploaded.',
    answer: 'Compress a whole folder and get one ZIP back, with all its subfolders.',
    formats: ['Any folder'],
    steps: ['Press Folder and drag your folder into the window.', 'Choose whether to keep the subfolders or put all files in one place.', 'Press Compress, then Download.'],
    sections: [
      {
        title: 'More than zipping',
        text: ['Windows and macOS can zip a folder too, but photos and videos stay as large as they were. This tool makes the pictures, videos and documents inside the folder smaller and then packs them.'],
      },
      {
        title: 'Keep or flatten the subfolders',
        text: ['Keep them for projects and backups, where paths matter. Flatten them when you want, for example, all photos from many subfolders in a single place. Files with the same name get a number.'],
      },
    ],
    faqs: [
      ['Why does my browser talk about uploading the folder?', 'That is the browser’s standard question when a page reads a folder. Your files stay on your device. Drag the folder in, and the question does not appear.'],
      ['How large can the folder be?', 'Up to 500 files. There is no size limit, but very large folders need enough memory on your device.'],
      PRIVATE,
    ],
    related: ['/compress-multiple-files', '/zip-compressor', '/archive-compressor', '/image-compressor'],
  },
  {
    group: 'Archive',
    path: '/compress-multiple-files',
    h1: 'Compress Multiple Files',
    title: 'Compress Multiple Files at Once Online Free | AIOCompress',
    description: 'Compress up to 500 photos, videos, PDFs and documents together and download one ZIP. Free, private and no sign-up.',
    answer: 'Compress photos, videos, PDFs and documents together, and download one ZIP.',
    formats: ['Images', 'Videos', 'PDF', 'Documents', 'Audio'],
    steps: ['Choose all your files at once, or drag them in. You can mix types.', 'Pick one setting for all of them.', 'Press Compress and download one ZIP.'],
    sections: [
      {
        title: 'One setting, the right method for each file',
        text: ['Every file is handled by its own compressor: photos as photos, videos as videos, PDFs as PDFs. The setting you choose applies to all of them.'],
      },
      {
        title: 'A total size for all files',
        text: ['Under More options you can enter one size in MB for the whole set, for example 25 MB for an email. Each file gets a share that matches its size.'],
      },
    ],
    faqs: [
      ['What if one file cannot be compressed?', 'Its original goes into the ZIP, and the page tells you which one it was.'],
      ['Can I get another archive type?', 'Yes. Choose 7Z, TAR or TAR.GZ under More options.'],
      PRIVATE,
    ],
    related: ['/folder-compressor', '/zip-compressor', '/image-compressor', '/video-compressor'],
  },

  /* ============================ Guides ============================ */
  {
    group: 'Guide',
    path: '/zip-vs-7z',
    h1: 'ZIP vs 7Z',
    title: 'ZIP vs 7Z: Which Is Smaller and Which to Use? | AIOCompress',
    description: 'ZIP opens everywhere, 7Z is usually smaller. See a measured comparison and when to use each archive format.',
    answer: 'Use ZIP to send files to others. Use 7Z when the smallest size matters.',
    formats: ['ZIP', '7Z'],
    steps: ['Choose two or more files.', 'Set the format to ZIP or 7Z under More options.', 'Compress twice and compare the sizes.'],
    sections: [
      {
        title: 'ZIP and 7Z compared',
        table: {
          head: ['', 'ZIP', '7Z'],
          rows: [
            ['Size', 'Good', 'Usually smaller'],
            ['Speed', 'Fast', 'Slower to create'],
            ['Opens without extra software', 'Windows, Mac, Linux, phones', 'Windows 11 only'],
            ['Method', 'Deflate, each file alone', 'LZMA2, all files together'],
            ['Our test: CSV, Word and Excel, 716 KB', '349 KB', '291 KB'],
          ],
        },
      },
      {
        title: 'When the difference disappears',
        text: ['Photos, videos and music are compressed already. Packed in ZIP or 7Z, they stay almost the same size, so choose ZIP for those.'],
      },
    ],
    faqs: [
      ['Is 7Z better than ZIP?', 'It is better at making text and data small. ZIP is better when someone else has to open the file.'],
      ['Can I turn a ZIP into a 7Z?', 'Unpack the ZIP, choose the files here and set the format to 7Z.'],
    ],
    related: ['/zip-compressor', '/7z-compressor', '/archive-compressor', '/lossy-vs-lossless-compression'],
  },
  {
    group: 'Guide',
    accept: 'image/*',
    filterType: 'images',
    path: '/jpg-vs-webp',
    h1: 'JPG vs WebP',
    title: 'JPG vs WebP: Size, Quality and When to Use Each | AIOCompress',
    description: 'WebP is usually smaller than JPG, but not always. See measured sizes for real photos and which format to choose.',
    answer: 'Use WebP on websites. Use JPG when a file has to open everywhere.',
    formats: ['JPG', 'WebP'],
    steps: ['Choose one image.', 'Set the format to JPG or WebP under More options.', 'Compress twice and compare.'],
    sections: [
      {
        title: 'Measured on real photos',
        text: ['Both photos were compressed on this site with the Recommended setting:'],
        table: { head: ['Photo', 'JPG', 'WebP'], rows: [['3840 × 2160 with smooth areas', '459 KB', '388 KB'], ['1920 × 1200 with fine texture', '380 KB', '466 KB']] },
      },
      {
        title: 'What the numbers mean',
        text: ['The first photo got 15% smaller as WebP. The second got larger, because WebP spent more data on its fine texture at that setting. So test your own pictures instead of converting everything blindly.'],
      },
      {
        title: 'Other differences',
        table: {
          head: ['', 'JPG', 'WebP'],
          rows: [['Transparent background', 'No', 'Yes'], ['Animation', 'No', 'Yes'], ['Without quality loss', 'No', 'Possible'], ['Opens in old programs', 'Yes', 'Often not']],
        },
      },
    ],
    faqs: [
      ['Is WebP better for Google rankings?', 'Not by itself. Smaller images make pages faster, and speed is one of many things Google looks at.'],
      ['Does converting a JPG to WebP improve it?', 'No. It can only keep the quality the JPG still has.'],
    ],
    related: ['/image-compressor/webp', '/image-compressor/jpg', '/webp-vs-avif', '/image-compressor'],
  },
  {
    group: 'Guide',
    accept: 'image/*',
    filterType: 'images',
    path: '/webp-vs-avif',
    h1: 'WebP vs AVIF',
    title: 'WebP vs AVIF: Which Image Format Is Smaller? | AIOCompress',
    description: 'AVIF is often smaller than WebP but slower to create. Compare real file sizes, speed and browser support.',
    answer: 'AVIF is often smaller. WebP is faster to make and opens in more programs.',
    formats: ['WebP', 'AVIF'],
    steps: ['Choose one image.', 'Set the format to WebP or AVIF under More options.', 'Compress twice and compare.'],
    sections: [
      {
        title: 'Measured on real photos',
        text: ['Both photos were compressed on this site with the Recommended setting:'],
        table: { head: ['Photo', 'WebP', 'AVIF'], rows: [['3840 × 2160 with smooth areas', '388 KB', '323 KB'], ['1920 × 1200 with fine texture', '466 KB', '486 KB']] },
      },
      {
        title: 'How to choose',
        list: [
          'Large photos on a website: try AVIF first.',
          'Many pictures that must be converted quickly: WebP.',
          'Pictures that people download and open elsewhere: WebP, or plain JPG.',
        ],
      },
      {
        title: 'Offering both on a website',
        text: ['With the HTML picture element you can list AVIF first, WebP second and JPG last. Each browser takes the first one it understands.'],
      },
    ],
    faqs: [
      ['Do all browsers support AVIF?', 'Current versions of Chrome, Firefox, Safari and Edge do. WebP has been supported for longer, so it also works in older versions.'],
      ['Why is AVIF slower?', 'It tries far more ways to describe each part of the picture before it picks the smallest.'],
    ],
    related: ['/image-compressor/avif', '/image-compressor/webp', '/jpg-vs-webp', '/image-compressor'],
  },
  {
    group: 'Guide',
    accept: 'video/*,.mkv',
    filterType: 'videos',
    path: '/h264-vs-h265',
    h1: 'H.264 vs H.265',
    title: 'H.264 vs H.265 (HEVC): Size and Compatibility | AIOCompress',
    description: 'H.265 makes smaller videos, H.264 plays on almost everything. Find out which codec to use for sharing, storage and the web.',
    answer: 'H.265 makes smaller files. H.264 plays on almost every device.',
    formats: ['MP4', 'MOV', 'MKV'],
    steps: chooseSteps('your video'),
    sections: [
      {
        title: 'The two codecs compared',
        table: {
          head: ['', 'H.264 (AVC)', 'H.265 (HEVC)'],
          rows: [
            ['Released', '2003', '2013'],
            ['Size at similar quality', 'Larger', 'Up to about half'],
            ['Plays on', 'Nearly everything', 'Newer devices; depends on the browser'],
            ['Work for your device', 'Little', 'More'],
            ['Good for', 'Sharing, websites, email', 'Storing 4K video'],
          ],
        },
      },
      {
        title: 'What this site uses',
        text: ['MP4, MOV and MKV results are saved as H.264, so that whoever gets the video can play it. If your original is H.265, for example from an iPhone, the saving is smaller, because it was packed well already.'],
      },
    ],
    faqs: [
      ['Is H.265 the same as HEVC?', 'Yes. They are two names for one standard, just as H.264 is also called AVC.'],
      ['Why does my H.265 video stutter?', 'Older devices have no chip for it and calculate every frame in software. An H.264 version plays smoothly.'],
    ],
    related: ['/video-compressor', '/video-compressor/mp4', '/video-compressor/mov', '/lossy-vs-lossless-compression'],
  },
  {
    group: 'Guide',
    path: '/lossy-vs-lossless-compression',
    h1: 'Lossy vs Lossless Compression',
    title: 'Lossy vs Lossless Compression: The Difference | AIOCompress',
    description: 'Lossless compression keeps every detail. Lossy compression drops what you hardly notice and gets much smaller. Examples for each.',
    answer: 'Lossless keeps every detail. Lossy drops what you hardly notice, and gets much smaller.',
    formats: ['Images', 'Videos', 'PDF', 'Audio', 'Documents'],
    steps: chooseSteps('a file'),
    sections: [
      {
        title: 'Which formats are lossy and which are lossless?',
        table: {
          head: ['Type', 'Lossless', 'Lossy'],
          rows: [['Images', 'PNG, WebP, AVIF', 'JPG, WebP, AVIF'], ['Audio', 'FLAC, ALAC', 'MP3, AAC, Opus'], ['Video', 'Rare, mostly for editing', 'H.264, H.265, AV1'], ['Files', 'ZIP, 7Z, GZ', 'Never']],
        },
      },
      {
        title: 'How each one saves space',
        text: [
          'Lossless compression finds repetition. Instead of writing the same word a thousand times, it writes it once and points back to it. Unpacked, the file is identical, down to the last bit.',
          'Lossy compression also leaves things out: tiny colour changes, sounds hidden behind louder ones, texture in fast movement. What is gone cannot be restored.',
        ],
      },
      {
        title: 'Which one to use',
        list: ['Text, spreadsheets, code and backups: always lossless.', 'Photos, videos and music for sharing: lossy.', 'Originals you want to edit later: lossless, or simply keep them as they are.'],
      },
    ],
    faqs: [
      ['How do I compress an image without losing quality?', 'Open More options, set Compress by to No quality loss, and press Compress. The saving is smaller than with the normal settings.'],
      ['Does compressing twice make a file worse?', 'With lossy formats, yes, a little every time. With lossless formats, no.'],
    ],
    related: ['/image-compressor/png', '/zip-compressor', '/compression-guide', '/zip-vs-7z'],
  },
];

export const getToolPage = (path: string) => toolPages.find((p) => p.path === path);
