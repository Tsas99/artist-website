import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';
import sharp from 'sharp';

import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'node:crypto';

export type UploadedMediaFile = {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
};

export type UploadedMediaResult = {
  url: string;
  publicId: string;
  type: 'image' | 'video';
};

@Injectable()
export class UploadService {
  constructor(
  private readonly prisma: PrismaService,
) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

  async uploadMedia(
    file: UploadedMediaFile,
  ): Promise<UploadedMediaResult> {
    const allowedImages = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    const allowedVideos = [
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];

    const isImage = allowedImages.includes(
      file.mimetype,
    );

    const isVideo = allowedVideos.includes(
      file.mimetype,
    );

    if (!isImage && !isVideo) {
      throw new BadRequestException(
        'Only JPG, PNG, WebP, MP4, WebM and MOV files are allowed.',
      );
    }

    /*
     * Original files may be larger than
     * Cloudinary's current image upload limit
     * because images are optimized before upload.
     */
    const IMAGE_ORIGINAL_MAX_SIZE =
      30 * 1024 * 1024;

    const VIDEO_MAX_SIZE =
      100 * 1024 * 1024;

    if (
      isImage &&
      file.size > IMAGE_ORIGINAL_MAX_SIZE
    ) {
      throw new BadRequestException(
        'Original image must be smaller than 30 MB.',
      );
    }

    if (
      isVideo &&
      file.size > VIDEO_MAX_SIZE
    ) {
      throw new BadRequestException(
        'Video must be smaller than 100 MB.',
      );
    }

    const type: 'image' | 'video' =
      isVideo ? 'video' : 'image';

    let uploadBuffer = file.buffer;

    /*
     * Optimize artwork images for the web.
     *
     * - Respect EXIF orientation
     * - Preserve aspect ratio
     * - No cropping
     * - Maximum long edge: 3200 px
     * - Never enlarge smaller images
     * - Convert to WebP
     */
    if (isImage) {
      try {
        uploadBuffer = await sharp(
          file.buffer,
        )
          .rotate()
          .resize({
            width: 3200,
            height: 3200,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({
            quality: 88,
          })
          .toBuffer();
      } catch (error) {
        console.error(
          'Image optimization error:',
          error,
        );

        throw new BadRequestException(
          'Image could not be processed.',
        );
      }
    }

    /*
     * Safety check after optimization.
     *
     * The current Cloudinary upload request
     * accepts images below 10 MB.
     */
    const CLOUDINARY_IMAGE_MAX_SIZE =
      10 * 1024 * 1024;

    if (
      isImage &&
      uploadBuffer.length >
        CLOUDINARY_IMAGE_MAX_SIZE
    ) {
      throw new BadRequestException(
        'The optimized image is still larger than 10 MB.',
      );
    }

    try {
      return await new Promise(
        (resolve, reject) => {
          const uploadStream =
            cloudinary.uploader.upload_stream(
              {
                folder: 'artist-website',
                resource_type: type,
              },
              (error, result) => {
                if (error) {
                  return reject(error);
                }

                if (!result) {
                  return reject(
                    new Error(
                      'Cloudinary upload failed',
                    ),
                  );
                }

                resolve({
                  url: result.secure_url,
                  publicId:
                    result.public_id,
                  type,
                });
              },
            );

          Readable.from(
            uploadBuffer,
          ).pipe(uploadStream);
        },
      );
    } catch (error) {
      console.error(
        'Cloudinary upload error:',
        error,
      );

      throw new InternalServerErrorException(
        'Media upload failed.',
      );
    }
  }




async createSignedUpload(
  workId: number | null,
  type: 'image' | 'video',
) {
  if (
    workId !== null &&
    (!Number.isInteger(workId) || workId <= 0)
  ) {
    throw new BadRequestException('Invalid work ID.');
  }

  if (type !== 'image' && type !== 'video') {
    throw new BadRequestException('Invalid media type.');
  }

  if (workId !== null) {
    const work = await this.prisma.work.findUnique({
      where: { id: workId },
      select: { id: true },
    });

    if (!work) {
      throw new BadRequestException('Work not found.');
    }
  }


  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new InternalServerErrorException(
      'Cloudinary is not configured.',
    );
  }

  const uploadId = randomUUID();
  const folder = 'artist-website';
  const publicId = `${folder}/${uploadId}`;

  const timestamp = Math.floor(Date.now() / 1000);

  const expiresAt = new Date(
    Date.now() + 5 * 60 * 1000,
  );

  // Restrict upload formats.
  const allowedFormats =
    type === 'image'
      ? 'jpg,jpeg,png,webp'
      : 'mp4,webm,mov';

  const overwrite = false;

  await this.prisma.mediaUploadIntent.create({
    data: {
      workId,
      publicId,
      type,
      expiresAt,
    },
  });

  // Sign all protected upload parameters.
  const signature = cloudinary.utils.api_sign_request(
    {
      timestamp,
      folder,
      public_id: uploadId,
      overwrite,
      allowed_formats: allowedFormats,
    },
    apiSecret,
  );

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    publicId: uploadId,
    fullPublicId: publicId,
    signature,
    resourceType: type,
    overwrite,
    allowedFormats,
  };
}





async verifyUploadedMedia(
  publicId: string,
  type: 'image' | 'video',
): Promise<UploadedMediaResult> {
  if (
    typeof publicId !== 'string' ||
    !publicId.startsWith('artist-website/') ||
    publicId.length > 255 ||
    (type !== 'image' && type !== 'video')
  ) {
    throw new BadRequestException(
      'Invalid uploaded media.',
    );
  }

  const allowedFormats =
    type === 'image'
      ? ['jpg', 'jpeg', 'png', 'webp']
      : ['mp4', 'webm', 'mov'];

  const maxSize =
    type === 'image'
      ? 10 * 1024 * 1024
      : 100 * 1024 * 1024;

  try {
    const resource = await cloudinary.api.resource(
      publicId,
      {
        resource_type: type,
      },
    );

    // Verify resource identity.
    if (
      resource.resource_type !== type ||
      resource.type !== 'upload' ||
      typeof resource.secure_url !== 'string' ||
      resource.public_id !== publicId
    ) {
      throw new BadRequestException(
        'Uploaded media verification failed.',
      );
    }

    // Verify actual file format.
    if (
      typeof resource.format !== 'string' ||
      !allowedFormats.includes(
        resource.format.toLowerCase(),
      )
    ) {
      throw new BadRequestException(
        'Uploaded media format is not allowed.',
      );
    }

    // Verify actual file size.
    if (
      typeof resource.bytes !== 'number' ||
      !Number.isFinite(resource.bytes) ||
      resource.bytes <= 0 ||
      resource.bytes > maxSize
    ) {
      throw new BadRequestException(
        'Uploaded media exceeds the allowed file size.',
      );
    }

    return {
      url: resource.secure_url,
      publicId: resource.public_id,
      type,
    };
  } catch (error) {
    if (error instanceof BadRequestException) {
      throw error;
    }

    console.error(
      'Cloudinary verification error:',
      error,
    );

    throw new BadRequestException(
      'Uploaded media could not be verified.',
    );
  }
}


async confirmUploadedMedia(
  publicId: string,
  type: 'image' | 'video',
): Promise<UploadedMediaResult> {
  if (
    typeof publicId !== 'string' ||
    !publicId.startsWith('artist-website/') ||
    publicId.length > 255 ||
    (type !== 'image' && type !== 'video')
  ) {
    throw new BadRequestException(
      'Invalid upload information.',
    );
  }

  const intent =
    await this.prisma.mediaUploadIntent.findUnique({
      where: { publicId },
    });

  if (
    !intent ||
    intent.workId !== null ||
    intent.type !== type ||
    intent.usedAt !== null ||
    intent.expiresAt <= new Date()
  ) {
    throw new BadRequestException(
      'Upload permission is invalid or expired.',
    );
  }

  const uploaded = await this.verifyUploadedMedia(
    publicId,
    type,
  );

  const consumed =
    await this.prisma.mediaUploadIntent.updateMany({
      where: {
        id: intent.id,
        workId: null,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        usedAt: new Date(),
      },
    });

  if (consumed.count !== 1) {
    throw new BadRequestException(
      'Upload permission has already been used or expired.',
    );
  }

  return uploaded;
}

async deleteMediaIfUnused(
  publicId: string,
  type: 'image' | 'video',
) {
  if (
    !publicId ||
    !publicId.startsWith('artist-website/') ||
    (type !== 'image' && type !== 'video')
  ) {
    return;
  }

  // Physical deletion is disabled by default.
  if (
    process.env.CLOUDINARY_DELETE_ENABLED !== 'true'
  ) {
    console.log(
      '[MEDIA CLEANUP DISABLED]',
      { publicId, type },
    );

    return;
  }

  try {
    // ==========================================
    // 1. CHECK DATABASE REFERENCES
    // ==========================================

    const counts = await Promise.all([
      this.prisma.exhibition.count({
        where: {
          OR: [
            { coverPublicId: publicId },
            { bannerPublicId: publicId },
          ],
        },
      }),

      this.prisma.exhibitionMedia.count({
        where: { publicId },
      }),

      this.prisma.work.count({
        where: { imagePublicId: publicId },
      }),

      this.prisma.workMedia.count({
        where: { publicId },
      }),

      this.prisma.about.count({
        where: { profileImagePublicId: publicId },
      }),

      this.prisma.press.count({
        where: { coverPublicId: publicId },
      }),

      this.prisma.pressMedia.count({
        where: { publicId },
      }),

      this.prisma.homeMedia.count({
        where: { publicId },
      }),

      this.prisma.news.count({
        where: { posterPublicId: publicId },
      }),
    ]);

    if (counts.some((count) => count > 0)) {
      return;
    }

    // ==========================================
    // 2. PROTECT SIGNED UPLOAD INTENTS
    // ==========================================

    const uploadIntent =
      await this.prisma.mediaUploadIntent.findUnique({
        where: { publicId },
        select: {
          expiresAt: true,
          usedAt: true,
        },
      });

    const now = Date.now();

    const UPLOAD_GRACE_PERIOD =
      24 * 60 * 60 * 1000;

    if (uploadIntent) {
      const protectUntil = Math.max(
        uploadIntent.expiresAt.getTime(),
        uploadIntent.usedAt?.getTime() ?? 0,
      ) + UPLOAD_GRACE_PERIOD;

      if (protectUntil > now) {
        return;
      }
    }

    // ==========================================
    // 3. PROTECT LEGACY WORK IMAGE URLS
    // ==========================================

    const legacyWorks =
      await this.prisma.work.findMany({
        select: {
          imageUrl: true,
          imageUrls: true,
        },
      });

    const isLegacyReference =
      legacyWorks.some((work) => {
        const urls = [
          work.imageUrl,
          ...work.imageUrls,
        ];

        return urls.some((url) => {
          if (!url) {
            return false;
          }

          try {
            const pathname = decodeURIComponent(
              new URL(url).pathname,
            );

            return pathname.includes(
              `/${publicId}`,
            );
          } catch {
            // Preserve potentially referenced
            // assets when the URL is malformed.
            return url.includes(publicId);
          }
        });
      });

    if (isLegacyReference) {
      return;
    }

    // ==========================================
    // 4. DELETE UNUSED CLOUDINARY ASSET
    // ==========================================

    const result = await this.deleteMedia(
      publicId,
      type,
    );

    if (
      result?.result !== 'ok' &&
      result?.result !== 'not found'
    ) {
      console.error(
        'Cloudinary cleanup returned an unexpected result:',
        {
          publicId,
          type,
          result,
        },
      );
    }
  } catch (error) {
    console.error(
      'Media cleanup failed. Run media audit:',
      {
        publicId,
        type,
        error,
      },
    );
  }
}



async deleteMedia(
  publicId: string,
  type: 'image' | 'video',
) {
  // Never physically delete media
  // unless explicitly enabled.

  if (
    process.env.CLOUDINARY_DELETE_ENABLED !== 'true'
  ) {
    console.log(
      '[CLOUDINARY DELETE SKIPPED]',
      { publicId, type },
    );

    return {
      result: 'skipped',
    };
  }

  if (
    !publicId ||
    !publicId.startsWith('artist-website/') ||
    (type !== 'image' && type !== 'video')
  ) {
    throw new BadRequestException(
      'Invalid media deletion request.',
    );
  }

  try {
    return await cloudinary.uploader.destroy(
      publicId,
      {
        resource_type: type,
        type: 'upload',
        invalidate: true,
      },
    );
  } catch (error) {
    console.error(
      'Cloudinary delete error:',
      error,
    );

    throw new InternalServerErrorException(
      'Media deletion failed.',
    );
  }
}

}