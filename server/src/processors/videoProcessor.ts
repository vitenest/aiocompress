import ffmpeg from 'fluent-ffmpeg';

export async function processVideo(inputPath: string, outputPath: string, settings: any): Promise<string> {
  return new Promise((resolve, reject) => {
    let command = ffmpeg(inputPath);

    // Map compression levels to CRF (Constant Rate Factor)
    // Lower CRF = higher quality, larger size. Higher CRF = smaller size, lower quality.
    let crf = 23; 
    let preset = 'medium';

    if (settings.level === 'Fastest') { crf = 23; preset = 'ultrafast'; }
    else if (settings.level === 'Balanced') { crf = 28; preset = 'veryfast'; }
    else if (settings.level === 'High Compression') { crf = 32; preset = 'faster'; }
    else if (settings.level === 'Maximum Compression') { crf = 38; preset = 'fast'; }

    // Use H.265 if requested, else H.264
    const vcodec = settings.method === 'h265' ? 'libx265' : 'libx264';
    
    command = command.videoCodec(vcodec)
                     .outputOptions([`-crf ${crf}`, `-preset ${preset}`]);

    // Handle resolution resize
    if (settings.resolution && settings.resolution !== 'original') {
      const res = parseInt(settings.resolution, 10);
      if (!isNaN(res)) {
        // e.g. scale to 720p height, proportional width
        command = command.size(`?x${res}`);
      }
    }

    // Advanced settings
    if (settings.advanced?.removeAudio) {
      command = command.noAudio();
    } else {
      // Compress audio to standard AAC
      command = command.audioCodec('aac').audioBitrate('128k');
    }

    // If a target size is requested, we would ideally do 2-pass encoding,
    // but for simplicity and speed, we will rely on CRF. 
    // In a production system, targetSize MB = (targetSize * 8192) / durationSeconds = Bitrate kbps.

    command.on('end', () => {
      resolve(outputPath);
    })
    .on('error', (err) => {
      reject(err);
    })
    .save(outputPath);
  });
}
