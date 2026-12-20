import glob
import os

from PIL import Image

def parse_qmd_sections(file_path):
    sections = {}
    current_section = None
    current_content = []

    with open(file_path, "r", encoding="utf-8") as f:
        for line in f:
            line_stripped = line.strip()

            # Check for H2 header
            if line_stripped.startswith("## "):
                # Save previous section
                if current_section is not None:
                    sections[current_section] = "".join(current_content).strip()

                # Start new section
                current_section = line_stripped[3:].strip()
                current_content = []
            else:
                if current_section is not None:
                    current_content.append(line)

        # Save last section
        if current_section is not None:
            sections[current_section] = "".join(current_content).strip()

    return sections

import glob
import os
from PIL import Image


def rescale_images(directory, pattern, width=None, height=None, output_dir=None):
    """
    Rescale all images in a directory.

    If both width and height are given, images are resized to exactly
    width × height using center-crop behavior.

    If only width is given, height is calculated to preserve the
    original aspect ratio.

    If only height is given, width is calculated to preserve the
    original aspect ratio.

    Args:
        directory: Path to directory containing images
        pattern: Filename pattern/prefix to match
        width: Optional target width in pixels
        height: Optional target height in pixels
        output_dir: Optional destination directory (defaults to same directory)

    Returns:
        List of processed filenames
    """
    if width is None and height is None:
        raise ValueError("At least one of width or height must be specified.")

    if output_dir is None:
        output_dir = directory

    os.makedirs(output_dir, exist_ok=True)

    extensions = ['*.jpg', '*.jpeg', '*.png', '*.bmp', '*.gif', '*.tiff', '*.webp']
    processed = []

    for ext in extensions:
        search_pattern = os.path.join(directory, pattern + ext)

        for filepath in glob.glob(search_pattern, recursive=False):
            with Image.open(filepath) as img:
                original_width, original_height = img.size

                # Calculate missing dimension while preserving aspect ratio
                if width is None:
                    target_width = round(original_width * height / original_height)
                    target_height = height

                elif height is None:
                    target_width = width
                    target_height = round(original_height * width / original_width)

                else:
                    target_width = width
                    target_height = height

                # Skip if already at target size
                if original_width == target_width and original_height == target_height:
                    continue

                # Convert to RGB if necessary
                if img.mode != 'RGB':
                    img = img.convert('RGB')

                if width is None or height is None:
                    # Preserve aspect ratio: resize directly
                    resized = img.resize(
                        (target_width, target_height),
                        Image.LANCZOS
                    )
                else:
                    # Both dimensions specified: resize to cover, then center-crop
                    scale_ratio = max(
                        width / original_width,
                        height / original_height
                    )

                    new_width = round(original_width * scale_ratio)
                    new_height = round(original_height * scale_ratio)

                    resized = img.resize(
                        (new_width, new_height),
                        Image.LANCZOS
                    )

                    left = (new_width - width) // 2
                    top = (new_height - height) // 2
                    right = left + width
                    bottom = top + height

                    resized = resized.crop(
                        (left, top, right, bottom)
                    )

                # Save
                output_path = os.path.join(
                    output_dir,
                    os.path.basename(filepath)
                )

                resized.save(output_path)
                processed.append(os.path.basename(filepath))

    return processed
