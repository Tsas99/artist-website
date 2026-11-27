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


  async deleteMedia(
    publicId: string,
    type: 'image' | 'video',
  ) {
    try {
      return await cloudinary.uploader.destroy(
        publicId,
        {
          resource_type: type,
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