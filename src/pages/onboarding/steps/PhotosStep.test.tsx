import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PhotosStep from './PhotosStep';

jest.mock('../../../utils/uploadImage', () => ({
  uploadProfileImage: jest.fn(),
  deleteProfileImage: jest.fn(async () => undefined),
}));

const { uploadProfileImage } = jest.requireMock('../../../utils/uploadImage') as {
  uploadProfileImage: jest.Mock;
};

function asFileList(files: File[]): FileList {
  const list = {
    length: files.length,
    item: (index: number) => files[index] ?? null,
    [Symbol.iterator]: function* iterator() {
      for (const file of files) yield file;
    },
  } as FileList;
  files.forEach((file, index) => {
    Object.defineProperty(list, index, {
      value: file,
      enumerable: true,
    });
  });
  return list;
}

describe('PhotosStep', () => {
  beforeEach(() => {
    uploadProfileImage.mockReset();
    uploadProfileImage.mockImplementation(async (file: File) => {
      return `https://cdn.example/${file.name}`;
    });
  });

  test('uploads multiple selected files up to three', async () => {
    const onChange = jest.fn();
    const { container } = render(<PhotosStep value={[]} onChange={onChange} />);

    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    expect(input.multiple).toBe(true);

    fireEvent.change(input, {
      target: {
        files: asFileList([
          new File(['a'], 'a.jpg', { type: 'image/jpeg' }),
          new File(['b'], 'b.jpg', { type: 'image/jpeg' }),
          new File(['c'], 'c.jpg', { type: 'image/jpeg' }),
          new File(['d'], 'd.jpg', { type: 'image/jpeg' }),
        ]),
      },
    });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([
        'https://cdn.example/a.jpg',
        'https://cdn.example/b.jpg',
        'https://cdn.example/c.jpg',
      ]);
    });
    expect(uploadProfileImage).toHaveBeenCalledTimes(3);
  });

  test('add control is available when slots remain', () => {
    render(
      <PhotosStep
        value={['https://cdn.example/a.jpg']}
        onChange={jest.fn()}
      />
    );
    expect(screen.getByLabelText(/add up to 2 photos/i)).toBeInTheDocument();
  });
});
