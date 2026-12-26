/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, select, vec2, float, length, mul, smoothstep, floor, add, mod, max, pow, clamp, div, min, mix, exp, step, vec4, sub, If, abs, Loop, Continue, sqrt, struct, vec3, log2, fract, dot } from 'three/tsl';
import { uBr_l, uMs, uMz, uMw, uFd_l, uO, uRg, uD_l } from '../dane.js';
import { inn, SZ, hgt } from './teren.js';
import { vn } from './szum.js';
import { H } from './kafelki.js';
import { usQ, usI, usH, usB } from './rzezba.js';


/* czy to obszar morza (w srodku mapy tylko polnocny brzeg zatoki) i czas dojscia fali do brzegu [s], ujemny na ladzie */

export const mzO = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return select( inn( p ).greaterThan( .5 ).and( p.y.greaterThan( - 9800. ) ), 0., 1. );

}, { p: 'vec2', return: 'float' } );

export const brT = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return uBr_l( vec2( p.x.div( SZ ).add( .5 ), p.y.add( 24576. ).div( 14592. ) ), 0. );

}, { p: 'vec2', return: 'float' } );

/* fala przyboju w punkcie o glebokosci h: wysokosc, piana, zalamanie, sila. Grzbiety ida z predkoscia zalezna od glebokosci, wiec sa rownolegle do brzegu;
   wysokosc rosnie na plyciznie i konczy sie na 0,78 glebokosci (McCowan) */
/* w glebi ujscia rzeki fale juz nie dochodza */

export const osl = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const l = float( length( p.sub( vec2( 19235., - 13400. ) ) ).add( mul( 260., vn( p.div( 600. ) ).sub( .5 ) ) ) ).toVar();

	return smoothstep( 3124., 3784., l );

}, { p: 'vec2', return: 'float' } );

export const prz = /*@__PURE__*/ Fn( ( [ p, T, h ] ) => {

	const f = float( uMs.x.add( T.div( uMs.y ) ).sub( p.x.mul( .0016 ) ).add( mul( .55, vn( p.mul( vec2( .0042, .0021 ) ).add( 7. ) ).sub( .5 ) ) ).add( mul( .10, vn( p.mul( .021 ) ).sub( .5 ) ) ) ).toVar();
	const n = float( floor( f.add( .5 ) ) ).toVar(), q = float( f.sub( n ) ).toVar();
	const hn = float( add( .42, mul( 1.05, vn( vec2( mod( n, 97. ).mul( 7.31 ), p.x.div( 260. ).add( mod( n, 31. ).mul( 3.7 ) ) ) ) ) ) ).toVar();
	const hp = float( add( .42, mul( 1.05, vn( vec2( mod( n.sub( 1. ), 97. ).mul( 7.31 ), p.x.div( 260. ).add( mod( n.sub( 1. ), 31. ).mul( 3.7 ) ) ) ) ) ) ).toVar();
	const hh = float( max( h, .05 ) ).toVar();
	const gr = float( pow( clamp( div( 14., hh ), 1., 40. ), .25 ) ).toVar();
	const H0 = float( uMz.w.mul( .80 ).mul( gr ).mul( osl( p ) ) ).toVar();
	const x = float( H0.mul( hn ).div( mul( .78, hh ) ) ).toVar(), xp = float( H0.mul( hp ).div( mul( .78, hh ) ) ).toVar();
	const H = float( mul( .78, hh ).mul( min( x, 1. ) ).mul( mix( 1., .62, smoothstep( 1.25, 2.6, x ) ) ) ).toVar();
	const st = float( smoothstep( .40, .95, x ) ).toVar();
	const w = float( mix( .21, .085, smoothstep( .10, .75, H.div( hh ) ) ) ).toVar();
	const wf = float( w.mul( mix( 1., .26, st ) ) ).toVar(), wb = float( w.mul( mix( 1., 1.9, st ) ) ).toVar();
	const k = float( q.div( select( q.lessThan( 0. ), wf, wb ) ) ).toVar();
	const e = float( H.mul( exp( k.negate().mul( k ) ).sub( mul( .886, wf.add( wb ) ) ) ) ).toVar();
	const br = float( smoothstep( .93, 1.12, x ) ).toVar(), bp = float( smoothstep( .93, 1.12, xp ) ).toVar();
	const wal = float( br.mul( smoothstep( float( - 1.9 ).mul( wf ), float( - .7 ).mul( wf ), q ) ).mul( smoothstep( mul( 1.4, wb ), mul( .1, wb ), q ) ) ).toVar();
	const wi = float( select( q.lessThan( 0. ), q.add( 1. ), q ) ).toVar();
	const sl = float( select( q.lessThan( 0. ), bp, br ).mul( exp( wi.negate().mul( uMs.y ).div( 5.5 ) ) ).mul( step( 0., select( q.lessThan( 0. ), 1., q ) ) ) ).toVar();

	return vec4( e, max( wal, sl.mul( .86 ) ), br.mul( wal ), H.div( hh ) );

}, { p: 'vec2', T: 'float', h: 'float', return: 'vec4' } );

/* dobieg i splyw wody na plazy: poziom czola nad spokojna woda, faza 0..1 */

export const dob = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const f = float( uMs.x.sub( p.x.mul( .0016 ) ).add( mul( .55, vn( vec2( p.x.mul( .0042 ), 3. ).add( 7. ) ).sub( .5 ) ) ).add( mul( .34, vn( vec2( p.x.mul( .017 ), 1. ) ).sub( .5 ) ) ).add( mul( .12, vn( vec2( p.x.mul( .09 ), 5. ) ).sub( .5 ) ) ) ).toVar();
	const n = float( floor( f ) ).toVar(), t = float( f.sub( n ) ).toVar();
	const hn = float( add( .35, mul( 1.0, vn( vec2( mod( n, 97. ).mul( 7.31 ), p.x.div( 140. ).add( mod( n, 31. ).mul( 3.7 ) ) ) ) ) ) ).toVar();

	return vec2( uMz.z.mul( hn ).mul( 4. ).mul( t ).mul( sub( 1., t ) ).sub( .05 ), t );

}, { p: 'vec2', return: 'vec2' } );

/* udzial fal przyboju; reszta to widmo */

export const przW = /*@__PURE__*/ Fn( ( [ p, h ] ) => {

	return inn( p ).mul( sub( 1., smoothstep( mul( 1.3, uMz.w ).add( 3. ), mul( 2.6, uMz.w ).add( 9. ), h ) ) );

}, { p: 'vec2', h: 'float', return: 'float' } );

/* dno razem ze skalami pod klifem */

export const dnoM = /*@__PURE__*/ Fn( ( [ p, l ] ) => {

	If( l.lessThan( .6 ).and( p.y.lessThan( - 14500. ) ).and( p.y.greaterThan( - 19000. ) ), () => {

		const u = vec4( usQ( p ) ).toVar();

		If( usI( u ).and( abs( u.z.sub( 41. ) ).lessThan( .5 ) ), () => {

			return usH( p, u, usB( p, u ) );

		} );

	} );

	return hgt( p, l );

}, { p: 'vec2', l: 'float', return: 'float' } );

export const moB = /*@__PURE__*/ Fn( ( [ p, zs ] ) => {

	If( zs.lessThanEqual( - .05 ), () => {

		return vec2( 1. );

	} );

	const f = float( uMs.x.sub( p.x.mul( .0016 ) ).add( mul( .55, vn( vec2( p.x.mul( .0042 ), 3. ).add( 7. ) ).sub( .5 ) ) ).add( mul( .34, vn( vec2( p.x.mul( .017 ), 1. ) ).sub( .5 ) ) ).add( mul( .12, vn( vec2( p.x.mul( .09 ), 5. ) ).sub( .5 ) ) ) ).toVar();
	const n = float( floor( f ) ).toVar(), t = float( f.sub( n ) ).toVar(), fi = float( 0. ).toVar(), da = float( 0. ).toVar(), ko_ = float( exp( float( - 9. ).mul( uMs.y ).div( uMw.x ) ) ).toVar();

	Loop( 10, ( { i } ) => {

		const m = float( n.sub( float( i ) ) ).toVar();
		const hn = float( add( .35, mul( 1.0, vn( vec2( mod( m, 97. ).mul( 7.31 ), p.x.div( 140. ).add( mod( m, 31. ).mul( 3.7 ) ) ) ) ) ) ).toVar();
		const q = float( sub( 1., zs.add( .05 ).div( uMz.z.mul( hn ) ) ) ).toVar();

		If( q.lessThanEqual( 0. ), () => {

			Continue();

		} );

		const s = float( mul( .5, sqrt( q ) ) ).toVar(), a = float( t.add( float( i ) ).sub( .5 ).sub( s ) ).toVar();

		If( a.lessThan( 0. ), () => {

			If( t.greaterThan( sub( .5, s ) ), () => {

				fi.assign( 1. );
				da.assign( 1. );

			} );

			Continue();

		} );

		a.mulAssign( uMs.y );
		fi.assign( max( fi, exp( a.negate().div( 3.4 ) ) ) );
		da.assign( max( da, exp( a.negate().div( uMw.x ) ).sub( ko_ ).div( sub( 1., ko_ ) ) ) );

	} );

	return vec2( fi, da );

}, { p: 'vec2', zs: 'float', return: 'vec2' } );

export const Mv = struct( {
	P: 'vec3',
	L: 'float',
	rel: 'vec3',
	q: 'vec2'
}, 'Mv' );

export const mzF = /*@__PURE__*/ Fn( ( [ p, h, l ] ) => {

	const w = float( przW( p, h ) ).toVar();
	const ol = float( osl( p ) ).toVar();
	const a0 = float( sub( 1., mul( .95, w ) ).mul( clamp( h.div( mul( .6, uMs.z ).add( .5 ) ), 0., 1. ) ) ).toVar(), a1 = float( mix( 1., .55, w ).mul( clamp( h.div( mul( .35, uMs.z ).add( .6 ) ), 0., 1. ) ) ).toVar(), a2 = float( clamp( h.div( .4 ), 0., 1. ) ).toVar();
	a0.mulAssign( mix( .03, 1., ol ) );
	a1.mulAssign( mix( .05, 1., ol ) );
	a2.mulAssign( mix( .30, 1., ol ) );
	const D = vec3( uFd_l( p.div( 1531. ), 0., max( l.sub( 2.58 ), 0. ) ).xyz.mul( a0 ).add( uFd_l( p.div( 233. ), 1., max( l.add( .136 ), 0. ) ).xyz.mul( a1 ) ) ).toVar();

	If( l.lessThan( .5 ), () => {

		D.addAssign( uFd_l( p.div( 31. ), 2., max( l.add( 3.05 ), 0. ) ).xyz.mul( a2 ) );

	} );

	return vec4( D, w );

}, { p: 'vec2', h: 'float', l: 'float', return: 'vec4' } );

/* wysokosc wody w punkcie; l = log2 kroku siatki w metrach */

export const mzP = /*@__PURE__*/ Fn( ( [ p, l ] ) => {

	const zb = float( dnoM( p, clamp( l.sub( 1.6 ), 0., 6. ).mul( step( 2.6, l ) ) ) ).toVar();
	const h = float( uMz.x.sub( zb ) ).toVar();

	If( h.lessThan( uMz.z.negate().mul( 1.5 ).sub( .3 ) ), () => {

		return vec3( 0., 0., uMz.x.sub( mul( 3., smoothstep( 4., 2., l ) ) ) );

	} );

	const D = vec4( mzF( p, max( h, 0. ), l ) ).toVar();
	const z = float( uMz.x.add( D.z ) ).toVar();

	If( D.w.greaterThan( .001 ), () => {

		const T = float( brT( p ) ).toVar();
		const b = vec4( prz( p, T, max( h, 0. ) ) ).toVar();
		z.addAssign( b.x.mul( D.w ).mul( smoothstep( 0., .35, h ) ) );

		If( h.lessThan( add( 1.6, uMz.z ) ), () => {

			const e = vec2( dob( p ) ).toVar();
			const g = float( uMz.x.add( e.x ).sub( zb ) ).toVar();
			const fi = float( max( g, 0. ).mul( .22 ).add( mul( .012, step( 0., g ) ) ) ).toVar();
			z.assign( max( z.mul( step( 0., h ) ).add( zb.sub( .4 ).mul( sub( 1., step( 0., h ) ) ) ), zb.add( fi ).sub( mul( .4, sub( 1., step( 0., g ) ) ) ) ) );

		} );

	} );

	return vec3( D.xy, z );

}, { p: 'vec2', l: 'float', return: 'vec3' } );

export const morzV = /*@__PURE__*/ Fn( ( [ aG, aI ] ) => {

	const cell = float( aI.z.div( 64. ) ).toVar();
	const g = vec2( aG.mul( 64. ) ).toVar(), p = vec2( aI.xy.add( g.mul( cell ) ) ).toVar();
	const d = float( length( vec3( p.sub( uO.xy ), uO.z.sub( uMz.x ) ) ) ).toVar();
	const m = float( smoothstep( .62, .95, d.div( aI.z.mul( uRg ) ) ) ).toVar();
	p.subAssign( fract( g.mul( .5 ) ).mul( 2. ).mul( cell ).mul( m ) );
	const D = vec3( mzP( p, log2( cell ).add( m ) ) ).toVar();
	const P_ = vec2( p.add( D.xy ) ).toVar();
	const e = vec2( P_.sub( uO.xy ) ).toVar();
	const r_ = Mv().toVar();
	r_.get( 'P' ).assign( vec3( P_, D.z ) );
	r_.get( 'L' ).assign( length( vec3( e, D.z.sub( uO.z ) ) ) );
	r_.get( 'rel' ).assign( vec3( e, D.z.sub( dot( e, e ).div( 12742000. ) ).sub( uO.z ) ) );
	r_.get( 'q' ).assign( p );

	return r_;

}, { aG: 'vec2', aI: 'vec4', return: 'Mv' } );

/* siatka piany: jasne scianki miedzy ciemnymi oczkami */

export const lace = /*@__PURE__*/ Fn( ( [ p, fp ] ) => {

	const u = vec2( p.add( vec2( vn( p.mul( .55 ) ), vn( p.mul( .55 ).add( 9. ) ) ).mul( 1.7 ) ) ).toVar();
	const a = float( uD_l( u.div( 4.7 ), 4., max( log2( fp.mul( 109. ) ), 0. ) ).b ).toVar(), b = float( uD_l( u.yx.div( 1.6 ).add( .3 ), 4., max( log2( fp.mul( 320. ) ), 0. ) ).b ).toVar(), c = float( uD_l( p.div( 11. ), 0., max( log2( fp.mul( 46. ) ), 0. ) ).b ).toVar();

	return mul( .27, a ).add( mul( .33, b ) ).add( mul( .54, c ) );

}, { p: 'vec2', fp: 'float', return: 'float' } );
