export async function callOpenAIOCR(imageFile: File): Promise<Record<string, any>> {
  const formData = new FormData();
  formData.append('image', imageFile);

  const response = await fetch('/api/ocr', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to extract OCR data');
  }

  const result = await response.json();
  let rawText = result.text;

  // Strip Markdown code block if present
  if (rawText.startsWith('```json')) {
    rawText = rawText.replace(/```json\n?/, '').replace(/```$/, '');
  }

  try {
    return JSON.parse(rawText);
  } catch (e) {
    console.error('Invalid JSON format from OpenAI:', rawText);
    throw new Error('Failed to parse extracted data');
  }
}
