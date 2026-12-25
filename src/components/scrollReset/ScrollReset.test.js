import React from 'react';
import { act, render } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import ScrollReset from './ScrollReset';

jest.mock('react-router-dom', () => {
    const { TextDecoder, TextEncoder } = require('util');
    Object.assign(global, { TextDecoder, TextEncoder });
    return jest.requireActual('react-router');
}, { virtual: true });

it('scrolls to the top only for new pages without an anchor', async () => {
    window.scrollTo = jest.fn();
    const router = createMemoryRouter([{ path: '*', element: <ScrollReset /> }]);
    render(<RouterProvider router={router} />);
    const go = (target) => act(() => router.navigate(target));

    await go('/contact/#contact');
    expect(window.scrollTo).not.toHaveBeenCalled();
    await go('/skills/');
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    await go(-1);
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
});
