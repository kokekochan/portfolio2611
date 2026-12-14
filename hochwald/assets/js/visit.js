import './navigation.js';
import { pageData } from './shared.js';
import { front } from './front.js';

const page=pageData();
front(page);

import { install } from './home.js';
install(page);
